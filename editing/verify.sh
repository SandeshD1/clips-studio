#!/usr/bin/env bash
# Smoke-test every editing tool end to end. Outputs go to a temp dir.
# Usage: bash editing/verify.sh   (needs network for yt-dlp, model and SFX checks)
set -uo pipefail
cd "$(dirname "$0")"
OUT="$(mktemp -d)"; FAIL=0
ok()  { printf '  \033[32mPASS\033[0m %s\n' "$*"; }
bad() { printf '  \033[31mFAIL\033[0m %s\n' "$*"; FAIL=1; }
run() { local name="$1"; shift; if out=$("$@" 2>&1); then ok "$name"; else bad "$name"; echo "$out" | tail -5 | sed 's/^/       /'; fi; }

echo "Versions"
echo "  ffmpeg  $(ffmpeg -version 2>/dev/null | head -1 | cut -d' ' -f3)"
echo "  yt-dlp  $(yt-dlp --version 2>/dev/null)"
echo "  whisper $(uv tool list 2>/dev/null | grep -m1 openai-whisper | cut -d' ' -f2)"
echo "  faster-whisper $(python3 -c 'import faster_whisper;print(faster_whisper.__version__)' 2>/dev/null)"
echo "  remotion $(node -p 'require("./remotion/node_modules/remotion/package.json").version' 2>/dev/null)"
echo "  hyperframes $(node -p 'require("./hyperframes/package.json").scripts.check.split("@")[1].split(" ")[0]' 2>/dev/null)"
echo "Checks"

run "ffmpeg encodes"      ffmpeg -v error -f lavfi -i testsrc=d=1:s=320x240 -f lavfi -i sine=d=1 -shortest "$OUT/ff.mp4"
run "yt-dlp downloads"    yt-dlp -q -x --audio-format mp3 -o "$OUT/speech.%(ext)s" \
                            'https://commons.wikimedia.org/wiki/File:En-us-hello.ogg'
run "whisper CLI -> srt"  bash -c "whisper '$OUT/speech.mp3' --model tiny.en --output_format srt --output_dir '$OUT' --fp16 False >/dev/null && grep -qi hello '$OUT/speech.srt'"
run "faster-whisper words" python3 -c "
from faster_whisper import WhisperModel
s,_=WhisperModel('tiny.en',device='cpu',compute_type='int8').transcribe('$OUT/speech.mp3',word_timestamps=True)
assert any('hello' in w.word.lower() for seg in s for w in seg.words)"
run "remotion renders"    bash -c "cd remotion && npx remotion render MyComp '$OUT/remotion.mp4' --log=error"
run "hyperframes check"   bash -c "cd hyperframes && npm run -s check"
run "hyperframes renders" bash -c "cd hyperframes && npm run -s render -- -o '$OUT/hyperframes.mp4' --quiet && test -s '$OUT/hyperframes.mp4'"
run "openverse SFX search" bash -c "python3 tools/sfx.py search whoosh -n 3 | grep -q freesound"
run "openverse music dl"  python3 tools/sfx.py get ambient --music -n 3 --pick 1 --out "$OUT/sfx"

echo "Outputs in $OUT"
exit $FAIL
