#!/usr/bin/env python3
"""Narration for the shorts: python3 editing/tools/tts.py lines.json out_dir

lines.json = [{"id": "n1", "text": "...", "voice": "pratham", "speed": 1.0, "lang": "hi"}, ...]
Writes out_dir/<id>.wav (silence trimmed) and out_dir/dur.json, like lemo-opuscar's Kokoro tts.py.

Voices
  pratham (default), rohan  - Piper hi_IN male voices (offline). Models live in editing/voices/ and are
                              fetched from huggingface.co/rhasspy/piper-voices on first use (about 63 MB each).
  anything else             - handed to Kokoro (~/lemo-opuscar), e.g. hf_alpha for a female Hindi voice,
                              hm_omega / hm_psi, or English voices such as am_michael.
House default: Hindi male narration uses "pratham" (the channel owner's choice, Dec 2026).
speed > 1 is faster (Piper length_scale = 1 / speed).
"""
import json, os, subprocess, sys, tempfile, urllib.request
if len(sys.argv) < 3:
    print(__doc__); sys.exit(2)
HERE = os.path.dirname(os.path.abspath(__file__))
VOICES = os.path.join(HERE, '..', 'voices')
PIPER = {'pratham': 'hi/hi_IN/pratham/medium/hi_IN-pratham-medium', 'rohan': 'hi/hi_IN/rohan/medium/hi_IN-rohan-medium'}
LIB = os.environ.get('LIB') or os.path.expanduser('~/lemo-opuscar')
lines, out = json.load(open(sys.argv[1], encoding='utf-8')), sys.argv[2]
os.makedirs(out, exist_ok=True)
for L in lines: L.setdefault('voice', 'pratham')

def model(v):
    base = os.path.join(VOICES, os.path.basename(PIPER[v]))
    for ext in ('.onnx', '.onnx.json'):
        if not os.path.exists(base + ext) or os.path.getsize(base + ext) == 0:
            os.makedirs(VOICES, exist_ok=True); print(f'fetching {v}{ext} ...')
            urllib.request.urlretrieve(f'https://huggingface.co/rhasspy/piper-voices/resolve/main/{PIPER[v]}{ext}', base + ext)
    return base + '.onnx'

def dur(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]).decode())

durs = {}
# Kokoro voices: one batch through lemo-opuscar
kok = [L for L in lines if L['voice'] not in PIPER]
# Hindi text must go to Kokoro with lang "hi": its default (en-us) reads Devanagari through the English phonemiser and
# wraps every phrase in spoken language-switch junk ("ही … इनुस")
kok = [{**L, 'lang': L.get('lang') or ('hi' if any('\u0900' <= ch <= '\u097f' for ch in L['text']) else 'en-us')} for L in kok]
if kok:
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False, encoding='utf-8') as f: json.dump(kok, f, ensure_ascii=False)
    subprocess.run([os.path.join(LIB, '.venv/bin/python'), os.path.join(LIB, 'core/tts/tts.py'), f.name, out], check=True)
    durs.update(json.load(open(os.path.join(out, 'dur.json'))))
# Piper voices
for L in lines:
    if L['voice'] not in PIPER: continue
    raw = os.path.join(out, L['id'] + '.raw.wav'); dst = os.path.join(out, L['id'] + '.wav')
    subprocess.run(['piper', '-m', model(L['voice']), '--length_scale', str(round(1 / float(L.get('speed', 1.0)), 3)), '-f', raw],
                   input=L['text'].encode('utf-8'), check=True, stderr=subprocess.DEVNULL)
    trim = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', trim, dst], check=True); os.remove(raw)
    durs[L['id']] = round(dur(dst), 3); print(L['id'], durs[L['id']], L['text'])
json.dump({L['id']: durs[L['id']] for L in lines}, open(os.path.join(out, 'dur.json'), 'w'), indent=1)
