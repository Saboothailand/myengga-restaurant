#!/bin/sh
set -e
git add .gitignore README.md CONTENT-NOTES.md RELEASE-STATUS.md dist server migrations scripts partials sync_components.py test-worker.mjs test_reservations.py reservations.py visit_stats.py dev_server.py wrangler.json templates/restaurant-v1
if ! git diff --cached --quiet; then git commit -m "Build isolated restaurant CMS, reservations, magazine, A4 menu and multilingual SEO"; fi
