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
for format in wide vertical; do
  "$PY" audio/mix.py "$format"
  (cd video && node render.mjs "$format")
  ffmpeg -y -v error -i "output/picture-$format.mp4" -i "output/audio/mix-$format.wav" \
    -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -shortest -movflags +faststart "output/nexusagent-demo-$format.mp4"
  echo "output/nexusagent-demo-$format.mp4"
done
