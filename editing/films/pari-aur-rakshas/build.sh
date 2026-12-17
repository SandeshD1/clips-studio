#!/bin/sh
# Rebuild "परी और राक्षस" from scratch: sh build.sh
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
cd "$HERE"
python3 ../../tools/tts.py lines.json vo                                   # dialogue: Kokoro hf_alpha / hf_beta, Piper pratham
python3 build_timeline.py                                                  # one timeline -> timeline.json + js/timeline.js
"$LIB/.venv/bin/python" mix.py                                             # score, foley, dialogue -> out/mix.wav
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 24 --workers 3 --size 1080x1920 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/pari-aur-rakshas.mp4" 24 4
node core/render/still.mjs "$HERE" 39 --size 1080x1920 --q nosubs=1 --prefix poster_ --out "$HERE/out/still" && cp "$HERE/out/still/poster_39.jpg" "$HERE/poster.jpg"
