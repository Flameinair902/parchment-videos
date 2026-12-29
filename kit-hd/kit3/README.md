# Reel Styles Kit (v3): four more looks for explainmethisstory
Styles: `cosmic` (Cosmic Scale), `exploded` (Exploded View), `lowpoly` (Low-Poly Atlas), `data` (Data Story).
The fifth style, `parchment`, keeps its own kit (the Parchment Map kit, v2).
Every style renders a 720x1280 Reel with a Kokoro voiceover, burned-in word captions (Reels safe zone) and a synthesised score mixed to -14 LUFS.

## Files
build.js, render.js, voice.py(.txt), tl.js, stills.js, frames.sh(.txt), common.js, fonts.css, package.json,
ref/{cosmic,exploded,lowpoly}.html(.txt) (the reference shells: player, CM, SFX, shared helpers), styles/<style>.js and styles/<style>.tl.js, examples/<style>.json

## Setup
cd ~/kit3 && npm i            # puppeteer-core + three@0.128.0 (three.js is inlined from node_modules, the CDN is blocked)
pip install --break-system-packages kokoro-onnx soundfile; voice models in ~/tts (same curl line as the Parchment kit)

## Pipeline
python3 voice.py <style> content.json content.vo.json vo.wav ~/tts     # prints D and each line's start/dur
node build.js <style> content.vo.json video.html
node render.js video.html video.mp4 poster.jpg vo.wav                  # prints slowFrames, maxFrameMs, pageErrors
node stills.js video.html check.jpg 1 5 9 p                           # quick stills at real seconds ("p" = poster), no video
bash frames.sh video.mp4 strip.jpg 6 poster.jpg                        # 6 frames + poster side by side
3D styles render through software WebGL, so slowFrames is high (frames take 100-550 ms): that is fine offline. pageErrors must be 0.

## How narration and picture sync
Each style computes a story timeline with named ANCHORS. Each "vo" line has "at": an anchor, in time order, one line per anchor at most.
voice.py warps time so every line starts on its beat (never squeezing a gap below 70% of its pace). USE EVERY ANCHOR the content creates,
or long silent stretches appear. `node tl.js <style> content.json` prints the anchors. Lines: {"at","text","caption"?} with numbers spelled out in text and as digits in caption.
Top-level: "voice": "af_heart" (or bf_emma for British), "speed": 1.05. The title line is the hook: under 3.5 s, 12 words max.

## Layout rules (all styles)
Text is kept inside the Reels safe zone: nothing above y=150 or below y=1000. Captions sit at y 900-965 and hide while a takeaway/highlight/counter card is up.
Keep title lines short (2-4 words each); long lines auto-shrink but read worse.

## cosmic: things at true relative size (planets, moons, stars, also asteroids, black holes as dark spheres)
{ "title1": "HOW BIG IS", "title2": "THE SUN?",
  "bodies": [ {"name","size": "12,742 km" (shown label), "r": radius relative to the first body (TRUE ratio), "paint": "earth|moon|rocky|gas|ice|sun|star",
               "color"?: base hex for rocky/sun/star, "colors"?: [band hexes] for gas/ice, "spot"?: hex, "ring"?: hex, "caps"?: true, "left"?: true (place left of the first, for a small companion)} ...],
  "counter"?: {"to": 1300000, "from"?: 0, "line": "Earths fit inside the Sun", "prefix"?, "suffix"?, "decimals"?},
  "take": {"line1": "And it's an", "line2": "average star."} }
Order: familiar first, then each bigger one; 3-5 bodies. Ratios up to ~2000x work. Anchors: title, body1..bodyN-1, count, take.
A star body ("sun"/"star") lights the scene and gets a glow when it is the last body.

## exploded: what's inside a thing, layer by layer (top part first)
{ "title1": "WHAT'S INSIDE", "title2": "A PHONE", "object": {"w": 7.1, "d": 14.7, "shape": "box|cyl"} (footprint in any real unit),
  "parts": [ {"name","h": thickness (same unit),"color","mat": "glass|screen|metal|plastic|matte|rubber|wood","shape"?: "box|cyl|ring","w"?,"d"?,
              "details"?: [{"shape": "box|cyl","x","z","w","d"?,"h","color","mat"}] (sit on top of the part; x/z from centre)} ... ] (3-7 parts, top to bottom),
  "hi": {"part": index, "detail"?: index, "label": "THE BIGGEST PART", "text": "is the battery.", "glow"?: hex},
  "take": {"line1": "5 layers.", "line2": "One slab."} }
Use real proportions; never draw a brand or logo. Anchors: title, part0..partN-1, hi, collapse, take.

## lowpoly: a historic route/campaign/trade road over stylised land (not a traced map)
World coordinates: x east (right) -6..6, z south (towards viewer) -8..5 (z negative = north = top of screen). Water is anything below height 0.05.
{ "title1": "Why Rome", "title2": "Built Roads", "date": "312 BC · Via Appia",
  "land": {"preset": "hills|sea", "blobs": [[x, z, radius, height], ...]} ("sea" + blobs of height ~2 makes islands/coasts; negative blobs carve bays and seas),
  "places": [{"id","name","x","z","city"?: true|false|"big","label"?: false}],
  "routes": [{"pts": ["placeId", [x,z], ..., "placeId"], "march"?: true (red arrow follows it after it draws), "branch"?: true (starts 0.5 s after the previous), "chip"?: "LEGION · 30 KM A DAY", "color"?}],
  "counter"?: {"to": 80000, "unit": "km", "line": "of paved road at its peak"},
  "take": {"line1": "Roads moved armies.", "line2": "Armies held land."} }
Anchors: title, route0..routeN-1, march<i> (for marching routes), count, take.

## data: a surprising statistic told with real, sourced numbers (plotted to scale, axes from 0)
{ "title": "short name", "source": "UN World Population Prospects 2022",
  "hook": {"tag": "WORLD POPULATION", "value": 8000000000, "prefix"?, "suffix"?, "decimals"?, "sub": "people. We crossed it in 2022."},
  "line"?: {"tag","title": ["one or two short lines"],"x": [x0,x1],"y": [0,ymax],"yTicks"?,"yFmt"?: "{v}B","xTicks"?,"points": [[x,y],...],
            "milestones"?: [{"x","label"?,"side"?: -1|1}],"span"?: [xa,xb] (re-traced in sand),"note"?: {"big": "+6 billion","small": "in just 95 years"}},
  "bars"?: {"tag","title": [...],"items": [{"label","value"}] (2-8),"key"?: index,"keyNote"?: "...","prefix"?,"suffix"?,"decimals"?},
  "cmp"?: {"tag"?,"a": {"label","value","unit"},"b": {...},"mult": "11×","sub": "faster"},
  "take": {"line1","line2","pillFrom"?: word index in line2 where the sand pill starts,"note"?: "one context line"} }
Use at least two of line/bars/cmp. Anchors: title, sub, line, span, bars, ring, cmp, mult, take (only those the content creates).
