#!/usr/bin/env bash
# Usage: ./build.sh all | edit      (see README.md)
set -euo pipefail
cd "$(dirname "$0")"
PY="${PYTHON:-.work/venv/bin/python}"
export KOKORO_DIR="${KOKORO_DIR:-.work/models}"
export ASR_DIR="${ASR_DIR:-.work/models/sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8}"
export SLOW="${SLOW:-6}"

if [ "${1:-}" = all ]; then
  "$PY" audio/voiceover.py
  node app/prepare-app.mjs
  trap 'app/stack.sh stop' EXIT
  # A fresh database per format, so each take shows the same screens.
  for format in wide vertical; do app/stack.sh; node record/record.mjs "$format"; done
elif [ "${1:-}" != edit ]; then
  echo "Usage: ./build.sh all | edit"; exit 1
fi

node audio/build-timeline.mjs
for format in wide vertical story; do "$PY" audio/mix.py "$format"; done

# <format> <sound> <cover>: 4:5 has the same length as vertical, so it shares its sound.
finish() {
  (cd video && node render.mjs "$1")
  ffmpeg -y -v error -i "output/picture-$1.mp4" -i "output/audio/mix-$2.wav" -i "brand/covers/$3" \
    -map 0:v -map 1:a -map 2:v -c:v copy -af alimiter=limit=0.8:level=false:latency=true -ar 48000 -c:a aac -aac_coder fast -b:a 256k -disposition:v:1 attached_pic \
    -t "$(node -p "require('./output/timeline-$2.json').duration")" -movflags +faststart "output/nexusagent-demo-$1.mp4"
  echo "output/nexusagent-demo-$1.mp4"
}
finish wide     wide     cover-16x9.jpg
finish vertical vertical cover-9x16.jpg
finish portrait vertical cover-4x5.jpg
finish story    story    cover-9x16.jpg
