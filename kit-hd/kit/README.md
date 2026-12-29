# Parchment Map kit (v2: tuned for Reels retention)
Files: build.js, render.js, package.json, voice.py(.txt), src/{css.html,fonts.css,land.json,lib.js,style.js,player.js}
1. npm i  (puppeteer-core only; Chrome at /usr/bin/google-chrome, ffmpeg on PATH)
2. Write content.json (schema below), then: python3 voice.py content.json content.vo.json vo.wav ~/tts
3. node build.js content.vo.json video.html && node render.js video.html video.mp4 poster.jpg vo.wav  -> prints {"slowFrames":0,...}

What v2 does (all automatic)
- The hook title is fully on screen in the first frame, and the narration starts at 0.08 s.
- The camera opens close on the start point, follows the marker, punches in on each stamp, then pulls back to show the whole route under the takeaway.
- Word-by-word captions of the narration are burned in (most viewers watch muted). They hide while the takeaway card is up.
- An optional odometer counts the distance live as the route draws.
- All text sits in the Reels safe zone (nothing in the top ~150 px, the bottom ~280 px or the right-hand button column).
- The poster (cover) shows the hook title over the finished route, with no cards or captions.

content.json schema
- title1 (italic line, <= 26 chars), title2 (big red line, 1-3 words, often the striking number), sub (UPPERCASE typewriter line, <= 38 chars)
  The title IS the hook a muted viewer reads: state the most surprising claim or result, not a label. Good: "A tank-raised turtle swam" / "11,500 km". Weak: "From a tank to" / "Japan".
- marker: "ship" (default) | "turtle" | "bird" | "bottle" | "pin". Pick what actually travels (a bird for a migration, a bottle for drift, a pin for walks, flights or land routes).
- scale: px per degree. Whole world 5.2; ocean basin 8-12; country/sea 18-35; city region 60+.
- D: seconds before the voiceover retime (about 11). poster is ignored in v2.
- route: [[lon, lat, arrivalSeconds], ...] real coordinates, times increasing, the FIRST point at ~0.5 s.
  lon is continuous: for a westward trip past -180 keep decreasing (e.g. -200), eastward past 180 keep increasing.
  Add points so the line goes around land, not across it.
- stamps: [{t, date (<= 12 chars), text (<= 20 chars), below?: true, sad?: true}] t = a route arrival time; one every 2-3 s. The last stamp is the arrival.
- labels: [[TEXT, lon, lat]] seas/regions in old-map style (optional; keep them off the marker's final position)
- odo (optional, preferred over counter when the journey has a sourced total distance): {"to": 11500, "unit": "km"}
- counter (optional): {t:[start,end], line1, from, to, line2 containing {n}}  for a striking number that is NOT the distance
- take: {t:[line1Start, line2Start], line1:[words], line2:[words]} last word turns red; ~1.5 s after the last stamp.
- cta (optional): a short follow prompt shown in the last second, e.g. "FOLLOW FOR DAILY MAP STORIES"

VOICEOVER (every video has one)
- pip install --break-system-packages kokoro-onnx soundfile
- Models (from GitHub releases, ~350 MB): mkdir -p ~/tts && cd ~/tts &&
  for f in kokoro-v1.0.onnx voices-v1.0.bin; do curl -sSL -o $f https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/$f; done
- Add to content.json: "voice": "af_heart", "speed": 1.1, "vo": [{"at": "title"|"stamp0".."stampN"|"counter"|"take", "text": "...", "caption"?: "..."}]
  One line per anchor, in time order. title is required; every stamp should have a line; counter/take if present.
  caption (optional): the on-screen version when the spoken text spells numbers out, e.g. text "nineteen ninety-six", caption "1996". Same words otherwise.
- voice.py retimes everything so each line starts on its beat, writes vo.wav and the caption word timings (vo_words).

Writing the narration so people keep watching
- Line 1 (title) is the hook: under 3.5 seconds, 12 words max, spoken from frame 0. It should say the same thing as the on-screen title. Open on the result or the contradiction ("This turtle grew up in a tank. Then she swam to Japan."). Never "In this video" or "Did you know".
- Short, spoken sentences. 6 to 14 words per line. Present tense. Concrete numbers and sensory detail.
- Each stamp line adds new information or tension: do not just read the stamp aloud.
- The second-to-last line ends on a question or open loop that the takeaway answers.
- Takeaway line: speak exactly the words on the takeaway card (10 words max), then silence.
- Write numbers the way they are said in text, and as digits in caption. Every fact spoken must be fact-checked too.
- Whole narration 50 to 70 words; the video ends up about 18 to 26 s (shorter Reels get more replays).
