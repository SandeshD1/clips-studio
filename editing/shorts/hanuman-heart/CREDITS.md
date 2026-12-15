# हनुमान जी ने अपना सीना क्यों चीर दिया? (Hanuman): credits, upload copy and rebuild

Based on the channel owner's Hindi script (the pearl necklace and Hanuman's heart, a story told in the Ramayana tradition).
Told for all ages: there is no wound or blood. Hanuman's chest opens as a glowing, gold-rimmed heart with Ram and Sita seated inside.

- **Animation:** soft-3D, built in code with three.js (MIT; assets/vendor/LICENSE-three) and rendered with HyperFrames.
  No images, footage or AI-generated pictures. Hanuman (monkey face, mukut, tail, gada), Ram, Sita, Lakshman, the courtiers,
  the Ayodhya court, the pearl necklace and the heart window are all modelled in code.
- **Narration:** Piper with the hi_IN "pratham" voice (rhasspy/piper-voices), offline. **Voice licence: CC BY-NC-SA 4.0 (non-commercial).**
- **Music:** composed in mix.py with CC0 samples (VS Chamber Orchestra: Community Edition and Versilian Community Sample
  Library, Versilian Studios): bansuri-style flute, harp, strings, horn, soft organ, timpani, gongs, bells, frame drum; drone
  and tanpura synthesised. 0–8 s suspense, 8–22 s calm bansuri, 22–38 s emotional strings, 38–55 s divine pad and bells,
  55 s to the end a sweet Ram dhun.
- **Sound effects:** Pixabay Content License (bundled with the HyperFrames media skill; no attribution required) plus synthesis
  (heartbeats, cracking pearls).
- **Fonts:** Mukta and Rozha One (SIL OFL 1.1, bundled in assets/fonts); Noto Color Emoji (SIL OFL 1.1) on the thumbnail.

Credit line for the voice: "Voice: Piper / pratham, CC BY-NC-SA 4.0" (non-commercial). Everything else in this film is free for commercial use.

## Upload copy (from the script)
- **Title:** हनुमान जी ने अपना सीना क्यों चीर दिया? 😱🚩
- **Description:** जानिए बजरंगबली की अटूट भक्ति और भगवान श्रीराम के प्रति उनके अनंत प्रेम की अद्भुत कथा।
- **Hashtags:** #हनुमानजी #जयश्रीराम #बजरंगबली #रामायण #हनुमान #सनातनधर्म #Hanuman #Shorts
- **Thumbnail:** thumbnail.jpg ("हनुमान के सीने में कौन था? 😱")

## Rebuild
```bash
python3 ../../tools/tts.py lines.json voice/raw
python3 build_timeline.py && python3 build_project.py
LIB=~/lemo-opuscar ~/lemo-opuscar/.venv/bin/python mix.py
npx hyperframes@0.10.4 render -o renders/hanuman-heart.mp4 --quality delivery
```
