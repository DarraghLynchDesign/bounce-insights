#!/usr/bin/env bash
# Re-runs the complete Webflow -> Astro port from a directory of raw live-site HTML.
#   1. fetch raw pages:   (see docs/MIGRATION.md) -> $RAW
#   2. bash scripts/port/run-all.sh $RAW
# Hand-maintained files (layout, global components, lib, page templates under src/pages/**/[slug]) are not touched.
set -euo pipefail
RAW="${1:?usage: run-all.sh <raw-html-dir>}"
node scripts/port/port-css.mjs "$RAW"
node scripts/port/port-pages.mjs "$RAW"
node scripts/migrate/build-seed.mjs
node scripts/port/optimize-images.mjs
python3 scripts/port/post-port.py
python3 scripts/port/bind_seo.py
node scripts/migrate/extract-heineken.mjs
node scripts/migrate/rebuild-legacy-case-studies.mjs
echo "Port complete. Run: npm run build"
