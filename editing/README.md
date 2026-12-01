# AI video editing toolkit

Tools for making and editing clips, set up so an AI agent (or you) can drive them
from the terminal.

| Tool | What it's for | How it's installed |
|---|---|---|
| FFmpeg 7+ | cutting, encoding, mixing, burning captions | system package; on Ubuntu the static build in `~/.local/bin` (lemo-opuscar needs 7+) |
| yt-dlp | downloading source videos/audio | `uv tool install "yt-dlp[default]"` |
| Whisper | transcripts and captions (SRT/VTT/JSON) | `uv tool install openai-whisper` (CLI) + `faster-whisper` (Python, word timestamps; what the app uses) |
| Remotion | React-based video compositions (`editing/remotion`) | `npx create-video@latest --blank` |
| HyperFrames | HTML/GSAP-based video compositions (`editing/hyperframes`) | `npx hyperframes init` |
| Piper TTS | offline AI voiceover (`editing/voices/`) | `pip install piper-tts`; voice `en_US-bryce-medium` |
| lemo-opuscar | 99 code-rendered film styles (Claude Code plugin, your fork) | `claude plugin install lemo-opuscar@lemolab`; library in `~/lemo-opuscar` |
| `tools/sfx.py` | search and download free SFX and music | stdlib Python, no install |

## Setup and check

```bash
bash editing/setup.sh    # installs only what is missing; safe to re-run
bash editing/verify.sh   # end-to-end smoke test of every tool
```

Requirements: Node 22+, Python 3.10+. `setup.sh` installs `uv` if needed.

## Quick reference

```bash
# Download
yt-dlp -f "bv*[height<=1080]+ba/b" -o "downloads/%(title)s.%(ext)s" URL
yt-dlp -x --audio-format mp3 URL                     # audio only

# Transcribe / captions
whisper clip.mp4 --model small --output_format srt   # also: vtt, json, all
python3 -c "from faster_whisper import WhisperModel as W; \
  [print(w.start, w.end, w.word) for s in W('small').transcribe('clip.mp4', word_timestamps=True)[0] for w in s.words]"

# Burn captions
ffmpeg -i clip.mp4 -vf subtitles=clip.srt -c:a copy captioned.mp4

# Remotion (React)
cd editing/remotion && npm run dev                   # studio at localhost:3000
npx remotion render MyComp out/video.mp4

# HyperFrames (HTML)
cd editing/hyperframes && npm run dev                # live preview
npm run check && npm run render                      # -> renders/*.mp4
```

## Sound effects and music

`tools/sfx.py` searches **Openverse** (no key needed), which indexes about
590k Freesound effects, 645k Jamendo music tracks and Wikimedia Commons audio.
By default it returns only licences that allow commercial use (CC0, CC BY,
CC BY-SA). Pass `--any-license` to include NC/ND.

```bash
python3 editing/tools/sfx.py search whoosh
python3 editing/tools/sfx.py search "lofi chill" --music --max-seconds 240
python3 editing/tools/sfx.py get whoosh --pick 1,3          # -> editing/assets/sfx/
python3 editing/tools/sfx.py get "crowd cheer" --pick 1 --out my/folder
```

Each download is logged in `CREDITS.md` and `credits.json` next to the file.
**CC BY and CC BY-SA need a credit line**: paste it into the video description.
CC0 needs nothing.

### Higher limits (optional)

Anonymous Openverse use is limited to 100 requests/min and 1000/day per IP.
Shared cloud IPs can hit that, so register a free token if needed:

```bash
curl -X POST https://api.openverse.org/v1/auth_tokens/register/ \
  -H 'Content-Type: application/json' \
  -d '{"name":"my-clips","description":"SFX for my videos","email":"you@example.com"}'
# confirm the email, then exchange client_id/client_secret for a token:
curl -X POST https://api.openverse.org/v1/auth_tokens/token/ \
  -d grant_type=client_credentials -d client_id=ID -d client_secret=SECRET
export OPENVERSE_TOKEN=...   # access_token from the response (valid ~12h)
```

For direct Freesound searches (finer filters, larger catalogue), get a free API
key at <https://freesound.org/apiv2/apply> and run
`FREESOUND_API_KEY=... python3 editing/tools/sfx.py search glitch --source freesound`.

## Notes

- **Voice licences:** check a Piper voice's MODEL_CARD before monetizing. `bryce`, `john` (public domain) and `joe` (CC0) are fine; `ryan`, `hfc_*`, `lessac` and the Hindi `pratham`/`priyamvada` voices are non-commercial or restricted. A sample Short lives in `shorts/onion-tears/`.

- **YouTube in cloud containers:** extraction works, but YouTube often returns
  403 on the media itself to datacenter IPs. On your own PC this is normally
  fine. Otherwise, pass `--cookies-from-browser` or use a residential connection.
- **yt-dlp and JS:** YouTube needs a JS runtime. `setup.sh` adds
  `--js-runtimes node` to the yt-dlp config when Deno isn't installed.
- **PyAV pin:** `faster-whisper` 1.2.1 breaks with PyAV 19 (`metadata_errors`
  error), so `av<19` is pinned in `requirements.txt`.
- **Remotion licence:** free for individuals and teams of up to 3. Larger
  companies need a licence: <https://www.remotion.dev/docs/license>.
- HyperFrames also installed its agent skills (`hyperframes`, `media-use`, ...)
  into `~/.claude/skills`, so Claude Code can author compositions directly.
