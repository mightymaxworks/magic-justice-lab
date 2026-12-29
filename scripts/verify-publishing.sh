#!/usr/bin/env bash
set -euo pipefail
test_dir="$(mktemp -d)"
test_token="$(openssl rand -hex 32)"
port=8792
for image in hero-magic-lab.webp gallery-collaboration.webp gallery-heritage.webp gallery-technology.webp; do
 npx --no-install wrangler r2 object put "magic-lab-assets/published/magic-justice-lab/$image" --file "media/publish/$image" --local --persist-to "$test_dir/data" --env ideas-test >/dev/null
done
npx --no-install wrangler dev --env ideas-test --ip 127.0.0.1 --port "$port" \
 --persist-to "$test_dir/data" --var "PUBLISHING_ADMIN_TOKEN:$test_token" >"$test_dir/worker.log" 2>&1 &
worker_pid=$!
trap 'kill "$worker_pid" 2>/dev/null || true; rm -rf "$test_dir"' EXIT
for attempt in $(seq 1 40); do
 if curl -fsS --max-time 2 "http://127.0.0.1:$port/api/health" >/dev/null 2>&1; then break; fi
 if ! kill -0 "$worker_pid" 2>/dev/null || [[ "$attempt" == 40 ]]; then sed '/PUBLISHING_ADMIN_TOKEN/d' "$test_dir/worker.log" >&2; exit 1; fi
 sleep 1
done
SITE_BASE="http://127.0.0.1:$port" PUBLISHING_TEST_TOKEN="$test_token" node scripts/verify-publishing.mjs
