#!/usr/bin/env python3
"""Voiceover for a Parchment Map video.

usage: python3 voice.py content.json content.vo.json vo.wav [models_dir]

content.json gains two fields:
  "voice": Kokoro voice id (default "af_heart"), optional "speed" (default 1.05)
  "vo": [{"at": "title" | "stamp0".."stampN" | "counter" | "take", "text": "..."}, ...]   in time order

Each line is synthesised, then the whole timeline (route, stamps, counter, takeaway, D) is
time-warped so every line starts on its anchor and never overlaps the next one. The picture
keeps its original pacing wherever the narration already fits.
"""
import json, sys, os
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

GAP, MAXGAP, LEAD, TAIL = 0.12, 0.45, 0.08, 1.5   # v2: tighter pauses, hook starts on frame ~3, shorter end hold (faster loop)

def main(src, dst, wav, models):
    C = json.load(open(src))
    k = Kokoro(os.path.join(models, "kokoro-v1.0.onnx"), os.path.join(models, "voices-v1.0.bin"))
    voice, speed = C.get("voice", "af_heart"), C.get("speed", 1.1)
    lang = "en-gb" if voice.startswith("b") else "en-us"
    def anchor(a):
        if a == "title": return 0.0
        if a.startswith("stamp"): return C["stamps"][int(a[5:])]["t"]
        if a == "counter": return C["counter"]["t"][0]
        if a == "take": return C["take"]["t"][0]
        raise ValueError(a)
    clips, sr = [], 24000
    for line in C["vo"]:
        s, sr = k.create(line["text"], voice=voice, speed=speed, lang=lang)
        nz = np.where(np.abs(s) > 0.01)[0]                   # trim silence at both ends
        s = s[max(0, nz[0] - 240): nz[-1] + 2400] if len(nz) else s
        clips.append(s)
    olds = [anchor(l["at"]) for l in C["vo"]]
    durs = [len(c) / sr for c in clips]
    news = []
    for i, o in enumerate(olds):
        if i == 0: news.append(max(o, 0.0)); continue
        # keep the picture's spacing, but never leave more than MAXGAP of silence between lines
        news.append(max(news[-1] + durs[i - 1] + GAP, min(news[-1] + (o - olds[i - 1]), news[-1] + durs[i - 1] + MAXGAP)))
    # piecewise-linear warp through (0,0) and the anchors; slope 1 after the last anchor
    xs, ys = [0.0], [0.0]
    for o, n in zip(olds, news):
        if o > xs[-1]: xs.append(o); ys.append(n)
    def W(t):
        if t >= xs[-1]: return ys[-1] + (t - xs[-1])
        return float(np.interp(t, xs, ys))
    r3 = lambda v: round(v, 3)
    C["route"] = [[lo, la, r3(W(t))] for lo, la, t in C["route"]]
    for s in C["stamps"]: s["t"] = r3(W(s["t"]))
    if C.get("counter"): C["counter"]["t"] = [r3(W(t)) for t in C["counter"]["t"]]
    C["take"]["t"] = [r3(W(t)) for t in C["take"]["t"]]
    if "poster" in C: C["poster"] = r3(W(C["poster"]))
    end = news[-1] + LEAD + durs[-1]
    C["D"] = r3(max(W(C["D"]), end + TAIL))
    # narration track at 48 kHz
    out = np.zeros(int(C["D"] * 48000) + 48000, dtype=np.float32)
    for n, c in zip(news, clips):
        c48 = np.interp(np.arange(0, len(c), sr / 48000), np.arange(len(c)), c).astype(np.float32)
        i = int((n + LEAD) * 48000); out[i:i + len(c48)] += c48[: len(out) - i]
    out = out[: int(C["D"] * 48000)]
    out *= 0.89 / max(1e-6, np.abs(out).max())
    sf.write(wav, out, 48000)
    # word timings for burned-in captions: spread each line's duration over its words by spoken weight
    def wt(w):
        core = "".join(ch for ch in w if ch.isalnum())
        return max(1.0, len(core)) + (2.5 if w[-1] in ".?!" else 1.2 if w[-1] in ",;:" else 0.6)
    words = []
    for li, (l, n, d) in enumerate(zip(C["vo"], news, durs)):
        ws = l.get("caption", l["text"]).split(); tot = sum(wt(w) for w in ws); t = n + LEAD; usable = d * 0.97
        for w in ws:
            dt = usable * wt(w) / tot; words.append([w, r3(t), r3(t + dt), li]); t += dt
    C["vo_words"] = words
    C["vo_timing"] = [{"at": l["at"], "start": r3(n + LEAD), "dur": r3(d)} for l, n, d in zip(C["vo"], news, durs)]
    json.dump(C, open(dst, "w"), ensure_ascii=False)
    print(json.dumps({"D": C["D"], "lines": C["vo_timing"]}))

if __name__ == "__main__":
    a = sys.argv
    main(a[1], a[2], a[3], a[4] if len(a) > 4 else os.path.expanduser("~/tts"))
