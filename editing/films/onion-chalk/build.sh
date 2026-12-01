#!/bin/sh
# One command: "Why Onions Make You Cry" (Chalkboard style, Lemo-Opuscar library)
#   LIB=~/lemo-opuscar sh build.sh
# Steps: fonts, chalk recordings, voice + speech check, events, mix, picture, master, reading-time check, subtitles, poster.
# Needs the library's core, voice and music tiers: sh <skill>/scripts/setup.sh deps voice music; ffmpeg 7+.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; NAME=onion-chalk; FPS=30; FRAME=31.5
cd "$HERE"
EMS=https://gitlab.com/oskay/svg-fonts/-/raw/master/fonts/EMS
for f in EMSDelight EMSCasualHand; do [ -f fonts/$f.svg ] || curl -sfL -o fonts/$f.svg "$EMS/$f.svg"; done
[ -f fonts/sub.ttf ] || { curl -sfL -o fonts/LXGWWenKai-Regular.ttf https://github.com/lxgw/LxgwWenKai/releases/download/v1.530/LXGWWenKai-Regular.ttf
  "$PY" -c "from fontTools import subset as s;o=s.Options();f=s.load_font('fonts/LXGWWenKai-Regular.ttf',o);x=s.Subsetter(o);x.populate(text=''.join(map(chr,range(32,127)))+'’‘“”…');x.subset(f);s.save_font(f,'fonts/sub.ttf',o)"; }
C=https://upload.wikimedia.org/wikipedia/commons; mkdir -p foley/raw
[ -f foley/raw/Chalkboard-writing.ogg ] || curl -sfL -o foley/raw/Chalkboard-writing.ogg "$C/3/36/Chalkboard-writing.ogg"
[ -f foley/raw/WWS_Chalk.ogg ] || curl -sfL -o foley/raw/WWS_Chalk.ogg "$C/2/20/WWS_Chalk.ogg"
[ -f foley/lib/index.json ] || "$PY" -I tools/foley_lib.py foley/lib tom=foley/raw/Chalkboard-writing.ogg wws=foley/raw/WWS_Chalk.ogg
"$PY" "$LIB/core/tts/tts.py" lines.json vo && "$PY" "$LIB/core/tts/asr_check.py" lines.json vo --lang en
# vo/dur.json must match VO in js/film.js (the picture is timed to the voice)
cd "$LIB"
node core/render/events.mjs "$HERE"
"$PY" "$HERE/audio.py"
node core/render/video.mjs "$HERE" --fps $FPS --workers 3 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/mix.wav" "$HERE/$NAME.mp4" $FPS 1
node core/render/readcheck.mjs "$HERE" > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { tail -20 "$HERE/out/readcheck.txt"; exit 1; }
"$PY" "$HERE/tools/srt.py" "$HERE/subtitles_en.srt"
node core/render/still.mjs "$HERE" $FRAME --q nosubs --out "$HERE/out" --prefix poster_
cp "$HERE/out/poster_$FRAME.jpg" "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
