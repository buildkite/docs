#!/usr/bin/env bash
# Runs in the site-checks Docker Compose service against the app service.
set -euo pipefail
cd "$(dirname "$0")"

base_url="${BASE_URL:-http://docs-app:3000}"

echo "--- Installing site check dependencies"
npm ci --ignore-scripts --no-audit --no-fund

echo "--- Waiting for the docs app at $base_url"
node --input-type=module -e "
  for (let attempt = 0; attempt < 300; attempt++) {
    try { if ((await fetch('$base_url/docs')).ok) process.exit(0); } catch {}
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  console.error('The docs app did not start');
  process.exit(1);
"

# Collect garbage before the CI container's memory limit, not V8's default.
export NODE_OPTIONS="${NODE_OPTIONS:+$NODE_OPTIONS }--max-old-space-size=1024"

echo "--- Checking HTML, Markdown, llms.txt links, and accessibility"
node check.mjs --base-url "$base_url" "$@"
