#!/usr/bin/env bash
# Usage: deploy/simai-server/smoke.sh <release root>
#
# Serves the release statically on 127.0.0.1 and requires the health path of
# .simai/app.json, the main pages and every same-site script and stylesheet the
# home page names to answer 200. A browser check of the live examples belongs
# after the deploy (check the live site, not this artifact alone).
set -euo pipefail

release="$(cd "${1:?usage: smoke.sh <release root>}" && pwd)"
port="$(node -e 'const s=require("net").createServer().listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})')"
log="$(mktemp)"
python3 -m http.server "$port" --bind 127.0.0.1 --directory "$release" > "$log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true; rm -f "$log"' EXIT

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
  check "$path"
done
assets="$(grep -oE '(src|href)="/[^"]+\.(js|css)"' "$release/ru/index.html" | sed -E 's/^(src|href)="//; s/"$//' | sort -u)"
count=0
for path in $assets; do check "$path"; count=$((count + 1)); done
[ "$fail" = 0 ] || exit 1
echo "release answers 200 on $health, six pages and $count home assets"
