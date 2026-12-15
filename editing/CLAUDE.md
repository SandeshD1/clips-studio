# Editing: house preferences

## Narration voice
- **Hindi male narration: use Piper "pratham"** (hi_IN-pratham-medium). The channel owner chose it in Dec 2026; use it for every new Hindi video unless they say otherwise.
- Generate with `python3 editing/tools/tts.py lines.json voice/raw` (default voice is pratham; it fetches the model into editing/voices/ if missing).
  Lines with a Kokoro voice (e.g. `"voice": "hf_alpha"` for a female Hindi character) are passed to Kokoro in the same run.
- Licence: pratham's voice data is CC BY-NC-SA 4.0 (non-commercial). The owner was told this in Dec 2026 and chose to keep pratham, so don't re-raise it per video; just note it in each film's CREDITS.md. Kokoro voices (Apache 2.0) are the commercial-safe fallback if they ask.
- Other options the owner heard and did not pick: Kokoro hm_omega, hm_psi; Piper rohan. Samples: editing/voices/hindi-male-samples/ (not committed).
