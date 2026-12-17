# जब कृष्ण ने एक साथ तोड़ा तीन लोगों का घमंड! (Krishna, Garuda, Hanuman): credits, upload copy and rebuild

Based on the channel owner's Hindi script. **This story comes from popular devotional folk tradition, not from the canonical
Mahabharata,** so the film calls itself "एक भक्ति लोककथा" on the title card. Keep it framed that way in the description too.

- **Animation:** soft-3D, built in code with three.js (MIT; assets/vendor/LICENSE-three) and rendered with HyperFrames.
  No images, footage or AI-generated pictures. Krishna, Ram, Satyabhama, Garuda (eagle face, crest, wings), Hanuman,
  the Sudarshan chakra, the Dwarka palace, the open sky and Hanuman's mountain are all modelled in code.
- **Narration:** Piper with the hi_IN "pratham" voice (rhasspy/piper-voices), offline. **Voice licence: CC BY-NC-SA 4.0 (non-commercial).**
- **Music:** composed in mix.py with CC0 samples (VS Chamber Orchestra: Community Edition and Versilian Community Sample
  Library, Versilian Studios): bansuri-style flute, harp, strings, brass, soft organ, timpani, gongs, bells, frame drum; drone
  and tanpura synthesised. 0–10 s suspense, 10–24 s serious cinematic, 24–35 s Garuda's flight with wing-beats and wind,
  35–57 s divine and powerful, 57 s to the end a sweet Ram dhun.
- **Sound effects:** Pixabay Content License (bundled with the HyperFrames media skill; no attribution required) plus synthesis
  (wing-beats, the chakra's hum, the comic gulp).
- **Fonts:** Mukta and Rozha One (SIL OFL 1.1, bundled in assets/fonts); Noto Color Emoji (SIL OFL 1.1) on the thumbnail.

Credit line for the voice: "Voice: Piper / pratham, CC BY-NC-SA 4.0" (non-commercial). Everything else in this film is free for commercial use.

## Upload copy (from the script)
- **Title:** जब कृष्ण ने एक साथ तोड़ा तीन लोगों का घमंड! 😱
- **Description:** भगवान श्रीकृष्ण की एक अद्भुत कथा, जो सिखाती है कि अहंकार से बड़ा कोई शत्रु नहीं। (यह कथा प्रचलित भक्ति लोककथाओं पर आधारित है।)
- **Hashtags:** #श्रीकृष्ण #हनुमानजी #गरुड़ #सुदर्शनचक्र #सनातनधर्म #हिंदूमाइथोलॉजी #जयश्रीराम #Shorts
- **Thumbnail:** thumbnail.jpg ("कृष्ण ने तोड़ा तीनों का घमंड! 😱")

## Rebuild
```bash
python3 ../../tools/tts.py lines.json voice/raw
python3 build_timeline.py && python3 build_project.py
LIB=~/lemo-opuscar ~/lemo-opuscar/.venv/bin/python mix.py
npx hyperframes@0.10.4 render -o renders/krishna-garuda.mp4 --quality delivery
```
