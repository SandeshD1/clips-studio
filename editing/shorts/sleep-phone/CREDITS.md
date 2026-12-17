# रात को देर तक फोन चलाने की खतरनाक आदत! (health-awareness reel): credits, upload copy and rebuild

Based on the channel owner's Hindi script. It is a health-awareness story, so the claims stay modest and general:
- The chart compares the 8–10 hours of sleep that teenagers need (American Academy of Sleep Medicine guidance for ages 13–18) with Rahul's 5 hours.
- It also shows bedtime being pushed later by late-night phone use.
- The end card says "सामान्य जानकारी · परेशानी हो तो डॉक्टर से मिलें" (general information; see a doctor if you have problems).

The film uses no scare tactics and makes no disease claims.

- **Animation:** soft-3D, built in code with three.js (MIT; assets/vendor/LICENSE-three) and rendered with HyperFrames.
  It uses no images, footage or AI-generated pictures. Everything is modelled in code:
  - the characters: Rahul, his mother and the doctor
  - the bedroom: wall clock, alarm clock, desk and phone
  - the clinic and the body-clock and sleep-hours chart
- **Narration:** Kokoro TTS, female Hindi voice "hf_alpha", offline. **Licence: Apache 2.0, so commercial use is fine.**
  The channel owner asked for a female voice for this video, so it does not use the usual pratham voice.
- **Music:** composed in mix.py with CC0 samples (VS Chamber Orchestra: Community Edition and Versilian Community Sample
  Library, Versilian Studios). Section by section:
  - Hook: ticking-clock suspense.
  - Story: playful pizzicato and glockenspiel.
  - Problem: slow, tired strings.
  - Clinic: curious marimba and vibraphone.
  - Advice: warm harp and strings.
  - Ending: a bright morning flute with birds and bells.
- **Sound effects:** Pixabay Content License (bundled with the HyperFrames media skill; no attribution required). The clock ticks, alarm ring and birds are synthesised.
- **Fonts:** Mukta and Rozha One (SIL OFL 1.1, bundled in assets/fonts). The thumbnail also uses Noto Color Emoji (SIL OFL 1.1).

Everything in this film is free for commercial use.

## Upload copy (from the script)
- **Title:** रात को मोबाइल चलाने की यह आदत आपकी नींद खराब कर रही है! 😱
- **Description:** क्या आप भी रात को देर तक मोबाइल चलाते हैं? राहुल की यह कहानी बताती है कि पूरी और समय पर नींद क्यों जरूरी है। (यह सामान्य जानकारी है; कोई परेशानी हो तो डॉक्टर से सलाह लें।)
- **Hashtags:** #HealthAwareness #HealthyLifestyle #HindiStories #HealthTips #SleepHealth #HindiShorts #Animation
- **Thumbnail:** thumbnail.jpg ("मोबाइल की एक गलती और सेहत पर असर! 😱")

## Rebuild
```bash
python3 ../../tools/tts.py lines.json voice/raw
python3 build_timeline.py && python3 build_project.py
LIB=~/lemo-opuscar ~/lemo-opuscar/.venv/bin/python mix.py
npx hyperframes@0.10.4 render -o renders/sleep-phone.mp4 --quality delivery
```
