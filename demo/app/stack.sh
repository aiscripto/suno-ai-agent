#!/usr/bin/env bash
# Starts everything the recording needs, on local ports only:
#   MongoDB :27117, scripted AI :4010, restaurant app :3100, industries app :3200
set -euo pipefail
cd "$(dirname "$0")/.."
export SLOW="${SLOW:-4}"
MONGOD="${MONGOD:-mongod}"
mkdir -p .work/db .work/log
stop() { [ -f .work/pids ] && xargs -r kill < .work/pids 2>/dev/null || true; rm -f .work/pids; }
[ "${1:-start}" = stop ] && { stop; exit 0; }
stop; sleep 1

run() { local log=$1; shift; setsid "$@" > ".work/log/$log" 2>&1 & echo $! >> .work/pids; }
run mongo.log "$MONGOD" --dbpath .work/db --port 27117 --bind_ip 127.0.0.1
run ai.log node app/mock-ai.mjs

export OPENAI_BASE_URL=http://localhost:4010/v1 OPENAI_API_KEY=demo-not-a-real-key
export SESSION_SECRET=demo-only COOKIE_SECURE=false NEXT_TELEMETRY_DISABLED=1
sleep 2
for db in main:3100 industries:3200; do
  uri="mongodb://127.0.0.1:27117/nexus_demo_${db%%:*}"
  MONGODB_URI="$uri" npx tsx --tsconfig ../tsconfig.json app/seed-us.ts
  MONGODB_URI="$uri" run "app-${db%%:*}.log" .work/app/node_modules/.bin/next start .work/app -p "${db##*:}"
done
for port in 3100 3200; do
  for _ in $(seq 40); do curl -sf -o /dev/null "localhost:$port/dashboard/login" && break; sleep 0.5; done
done
echo "Demo stack is up (SLOW=$SLOW)"
