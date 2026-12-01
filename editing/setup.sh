#!/usr/bin/env bash
# Install the AI video editing toolchain, skipping anything already present.
#   FFmpeg, yt-dlp, Whisper (openai-whisper CLI + faster-whisper), Remotion,
#   HyperFrames. Sound effects/music need no install (editing/tools/sfx.py).
# Linux/macOS. Safe to re-run. Usage: bash editing/setup.sh
set -euo pipefail
cd "$(dirname "$0")"
have() { command -v "$1" >/dev/null 2>&1; }
say() { printf '\033[1m==> %s\033[0m\n' "$*"; }
SUDO=""; [ "$(id -u)" -ne 0 ] && have sudo && SUDO="sudo"

# --- prerequisites: Node 22+ (HyperFrames), Python 3.10+, uv -----------------
have node || { echo "Node.js 22+ is required: https://nodejs.org"; exit 1; }
node -e 'process.exit(+process.versions.node.split(".")[0] >= 22 ? 0 : 1)' \
  || { echo "Node $(node -v) found; HyperFrames needs Node 22+"; exit 1; }
if ! have uv; then
  say "installing uv"; curl -LsSf https://astral.sh/uv/install.sh | sh
  export PATH="$HOME/.local/bin:$PATH"
fi

# --- FFmpeg ------------------------------------------------------------------
# lemo-opuscar needs FFmpeg 7+ (6.x misreports audio length after loudnorm); Ubuntu 24.04 ships 6.1,
# so on Linux x86_64 put the official static build in ~/.local/bin, ahead of the system copy.
ffmajor() { ffmpeg -version 2>/dev/null | sed -n '1s/^ffmpeg version n\{0,1\}\([0-9]*\).*/\1/p'; }
if have ffmpeg && [ "$(ffmajor)" -lt 7 ] 2>/dev/null && [ "$(uname -sm)" = "Linux x86_64" ]; then
  say "upgrading ffmpeg $(ffmajor).x -> static 7+ in ~/.local/bin"
  T=$(mktemp -d); U=https://johnvansickle.com/ffmpeg/releases/ffmpeg-release-amd64-static.tar.xz
  (cd "$T" && curl -sSLO "$U" && curl -sSLO "$U.md5" && md5sum -c --quiet ./*.md5 && tar xf ./*.tar.xz \
    && mkdir -p "$HOME/.local/bin" && install -m755 ffmpeg-*-static/ffmpeg ffmpeg-*-static/ffprobe "$HOME/.local/bin/")
  rm -rf "$T"; export PATH="$HOME/.local/bin:$PATH"; hash -r
fi
if have ffmpeg && have ffprobe; then say "ffmpeg present: $(ffmpeg -version | head -1)"
elif have apt-get; then say "installing ffmpeg"; $SUDO apt-get update -qq && $SUDO apt-get install -y -qq ffmpeg
elif have brew; then say "installing ffmpeg"; brew install ffmpeg
else echo "Install FFmpeg from https://ffmpeg.org/download.html"; exit 1; fi

# --- yt-dlp (official: pip/uv package with the [default] extras incl. yt-dlp-ejs)
if have yt-dlp; then say "yt-dlp present: $(yt-dlp --version)"; uv tool upgrade yt-dlp 2>/dev/null || true
else say "installing yt-dlp"; uv tool install "yt-dlp[default]"; fi
# YouTube needs a JS runtime; yt-dlp only enables Deno by default, so allow Node.
CFG="${XDG_CONFIG_HOME:-$HOME/.config}/yt-dlp/config"
if ! have deno && ! grep -qs -- '--js-runtimes' "$CFG"; then
  mkdir -p "$(dirname "$CFG")"; echo '--js-runtimes node' >> "$CFG"; say "yt-dlp: enabled node JS runtime"
fi

# --- Whisper -----------------------------------------------------------------
# openai-whisper CLI (official). CPU-only torch on Linux without an NVIDIA GPU.
if have whisper; then say "whisper present"
else
  say "installing openai-whisper"
  if [ "$(uname)" = Linux ] && ! have nvidia-smi; then
    uv tool install openai-whisper --extra-index-url https://download.pytorch.org/whl/cpu \
      --index-strategy unsafe-best-match
  else uv tool install openai-whisper; fi
fi
# faster-whisper is the engine the Clips Kitty app itself uses (requirements.txt).
# av<19: faster-whisper 1.2.1 passes metadata_errors, which PyAV 19 removed.
if python3 -c 'import faster_whisper, av; assert int(av.__version__.split(".")[0]) < 19' 2>/dev/null; then
  say "faster-whisper present"
else say "installing faster-whisper"; python3 -m pip install -q "faster-whisper>=1.2.1,<2" "av<19"; fi

# --- Piper TTS (voiceover). Default voice: bryce (public-domain data, OK commercially).
# Many Piper voices (ryan, hfc_*, Hindi pratham/priyamvada) are CC BY-NC-SA: not for monetized videos.
if python3 -c 'import piper' 2>/dev/null; then say "piper present"
else say "installing piper-tts"; python3 -m pip install -q "piper-tts>=1.5.0,<2"; fi
[ -f voices/en_US-bryce-medium.onnx ] || python3 -m piper.download_voices --data-dir voices en_US-bryce-medium

# --- Remotion ----------------------------------------------------------------
if [ -d remotion/node_modules/remotion ]; then say "remotion deps present"
else say "installing remotion deps"; (cd remotion && npm ci --no-audit --no-fund); fi
(cd remotion && npx remotion browser ensure >/dev/null) && say "remotion headless chrome ready"

# --- HyperFrames -------------------------------------------------------------
# The project's npm scripts pin the CLI version and fetch it via npx.
(cd hyperframes && npx --yes "$(node -p 'require("./package.json").scripts.check.split(" ")[2]')" --version >/dev/null) \
  && say "hyperframes CLI ready"

# --- lemo-opuscar film styles (Claude Code plugin from the SandeshD1 fork) ------
if have claude && ! claude plugin list 2>/dev/null | grep -q 'lemo-opuscar@lemolab'; then
  say "installing lemo-opuscar plugin"
  claude plugin marketplace add SandeshD1/lemo-opuscar && claude plugin install lemo-opuscar@lemolab
fi
LS=$(ls -d "$HOME"/.claude/plugins/cache/lemolab/lemo-opuscar/*/skills/lemo-opuscar/scripts/setup.sh 2>/dev/null | tail -1)
[ -n "$LS" ] && LEMO_OPUSCAR_REPO=https://github.com/SandeshD1/lemo-opuscar.git sh "$LS" deps voice | tail -2

say "done - run: bash editing/verify.sh"
