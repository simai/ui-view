#!/usr/bin/env bash
# Usage: scripts/publish-local.sh [target directory]
#
# Copies the built site (build_production) to the local review host, by default
# ~/Sites/ui-view.test, served as https://ui-view.test by ServBay. The
# copy is exact (rsync --delete) except for the landing transform below.
#
# The live examples run in sandboxed srcdoc frames (sandbox="allow-scripts"),
# whose origin is opaque, and the copy keeps them so, as GitHub Pages serves
# them: an example has no storage there. Until 2026-12-10 the copy also gave
# the frames allow-same-origin, because Chromium's Local Network Access then
# blocked an opaque-origin frame's requests to a loopback address; Chrome 158
# loads the runtime into such a frame on https://ui-view.test (127.0.0.1) and
# on 127.0.0.1 itself. With the site's origin the frames had localStorage, the
# examples that open their list head's view strip the first time opened it,
# their heights were recorded with it, and on view.simai.io four examples held
# 54-62 px that nothing drew. The copy now shows what the public site shows.
#
# The copy's home page also gets the connection line in its hero and its live
# example without code tabs (scripts/landing-transform.mjs, Docara requests 9,
# 14 and 15).
set -euo pipefail

SITE="$(cd "$(dirname "$0")/.." && pwd)"
SOURCE="$SITE/build_production"
TARGET="${1:-$HOME/Sites/ui-view.test}"

[ -f "$SOURCE/index.html" ] || { echo "no build at $SOURCE: run scripts/build.sh first" >&2; exit 1; }
mkdir -p "$TARGET"
rsync -a --delete "$SOURCE/" "$TARGET/"

frames=$(grep -rho 'sandbox="allow-scripts"' "$TARGET" --include='*.html' | wc -l | tr -d ' ' || true)
if grep -rq 'allow-same-origin' "$TARGET" --include='*.html'; then
  echo "an example frame of the copy has allow-same-origin: the copy must keep the build's sandbox" >&2
  exit 1
fi
# The home page's hero line and clean example (see scripts/landing-transform.mjs).
node "$SITE/scripts/landing-transform.mjs" "$TARGET"
echo "published $(find "$TARGET" -type f | wc -l | tr -d ' ' || true) files to $TARGET ($frames example frames sandboxed as on GitHub Pages)"
