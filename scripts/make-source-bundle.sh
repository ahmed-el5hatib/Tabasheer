#!/bin/sh
# Builds a sanitized source zip: no captured reference data, no node_modules.
set -e
cd "$(dirname "$0")/.."
OUT=${1:-/tmp/wb-offline-source.zip}
rm -f "$OUT"
zip -qr "$OUT" . -x 'node_modules/*' 'node_modules' 'scripts/web-r*' 'scripts/gen-webicons.py' 'dist/*' '*.log' 'assets-original/*' 'test/shots/*'
