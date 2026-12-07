#!/usr/bin/env bash
# Usage: deploy/site/smoke.sh <release root> [base path]
#
# Serves the release statically on 127.0.0.1 under [base path] ("/" by
# default; "/ui-view/" for the github.io project site) and requires the health
# path of .simai/app.json, the main pages and every same-site script and
# stylesheet the home page names to answer 200. A browser check of the live
# examples belongs after the deploy (check the live site, not this artifact
# alone).
set -euo pipefail

release="$(cd "${1:?usage: smoke.sh <release root> [base path]}" && pwd)"
prefix="${2:-/}"
prefix="/${prefix#/}"
prefix="${prefix%/}"
serve="$(mktemp -d)"
mkdir -p "$serve$prefix"
cp -R "$release/." "$serve$prefix/"
port="$(node -e 'const s=require("net").createServer().listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')"
log="$(mktemp)"
python3 -m http.server "$port" --bind 127.0.0.1 --directory "$serve" > "$log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -rf "$log" "$serve"' EXIT

health="$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")).health.path)' "$release/.simai/app.json")"
base="http://127.0.0.1:$port"
for _ in $(seq 1 30); do curl -s -o /dev/null "$base/" && break; sleep 1; done

fail=0
check() {
  local code
  code="$(curl -s -o /dev/null -w '%{http_code}' "$base$1")"
  if [ "$code" != 200 ]; then echo "$1 answered $code" >&2; fail=1; fi
}
for path in "$health" /ru/components/ /ru/components/view/ /ru/guide/ /ru/guide/connection/ /ru/properties/ /ru/recipes/; do
  check "$prefix$path"
done
# The home page's own asset addresses already carry the base path; one that
# does not would 404 here, which is the point.
assets="$(grep -oE '(src|href)="/[^"]+\.(js|css)"' "$release/ru/index.html" | sed -E 's/^(src|href)="//; s/"$//' | sort -u)"
count=0
for path in $assets; do check "$path"; count=$((count + 1)); done
[ "$fail" = 0 ] || exit 1
echo "release answers 200 under ${prefix:-/} on $health, six pages and $count home assets"
