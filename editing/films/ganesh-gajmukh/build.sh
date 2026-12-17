#!/bin/sh
# Rebuild "गजमुख" from scratch: sh build.sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
cd "$HERE"
python3 ../../tools/tts.py lines.json vo                                   # narration: Piper pratham
python3 build_timeline.py                                                  # one timeline -> timeline.json + js/timeline.js
"$LIB/.venv/bin/python" mix.py                                             # score, foley, narration -> out/mix.wav
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 24 --workers 3 --size 1080x1920 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/ganesh-gajmukh.mp4" 24 0   # no grain: keeps the knife edges
node core/render/still.mjs "$HERE" 58.6 --size 1080x1920 --q nosubs=1 --prefix poster_ --out "$HERE/out/still" && cp "$HERE/out/still/poster_58.6.jpg" "$HERE/poster.jpg"
