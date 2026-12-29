#!/usr/bin/env python3
"""Voiceover for a Reel styles kit video (v3).

usage: python3 voice.py <style> content.json content.vo.json vo.wav [models_dir]

content.json carries "voice" (Kokoro id, default "af_heart"), "speed" (default 1.05) and
"vo": [{"at": "<anchor>", "text": "...", "caption"?: "..."}, ...] in time order.
Anchor names come from the style's timeline (node tl.js <style> content.json prints them).

Each line is synthesised; then a time-warp (story time -> real time) is written to content.vo.json
so every narrated beat starts on its line and lines never overlap. The page plays story time
warp^-1(t), so the picture keeps its pacing wherever the narration already fits.
"""
import json, sys, os, subprocess
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

GAP, MAXGAP, LEAD, TAIL, MINRATIO = 0.12, 0.45, 0.08, 1.5, 0.7   # MINRATIO: never squeeze the picture between two lines below 70% of its pace
HERE = os.path.dirname(os.path.abspath(__file__))

def main(style, src, dst, wav, models):
    C = json.load(open(src))
    tl = json.loads(subprocess.check_output(["node", os.path.join(HERE, "tl.js"), style, src]))
    A, D0 = tl["anchors"], tl["D"]
    for l in C["vo"]:
        if l["at"] not in A: raise SystemExit("unknown anchor %r; this content has: %s" % (l["at"], ", ".join(A)))
    k = Kokoro(os.path.join(models, "kokoro-v1.0.onnx"), os.path.join(models, "voices-v1.0.bin"))
    voice, speed = C.get("voice", "af_heart"), C.get("speed", 1.05)
    lang = "en-gb" if voice.startswith("b") else "en-us"
    clips, sr = [], 24000
    for line in C["vo"]:
        s, sr = k.create(line["text"], voice=voice, speed=speed, lang=lang)
        nz = np.where(np.abs(s) > 0.01)[0]
        s = s[max(0, nz[0] - 240): nz[-1] + 2400] if len(nz) else s
        clips.append(s)
    olds = [float(A[l["at"]]) for l in C["vo"]]
    if any(b <= a for a, b in zip(olds, olds[1:])): raise SystemExit("vo lines must be in time order with distinct anchors: %s" % olds)
    durs = [len(c) / sr for c in clips]
    news = []
    for i, o in enumerate(olds):
        if i == 0: news.append(max(o, 0.0)); continue
        og = o - olds[i - 1]
        news.append(max(news[-1] + durs[i - 1] + GAP, min(news[-1] + og, news[-1] + durs[i - 1] + MAXGAP), news[-1] + og * MINRATIO))
    xs, ys = [0.0], [0.0]
    for o, n in zip(olds, news):
        if o > xs[-1] + 1e-6: xs.append(o); ys.append(n)
        elif o <= 1e-6: ys[0] = n
    W = lambda t: ys[-1] + (t - xs[-1]) if t >= xs[-1] else float(np.interp(t, xs, ys))
    r3 = lambda v: round(v, 3)
    end = news[-1] + LEAD + durs[-1]
    Dr = r3(max(W(D0), end + TAIL))
    C["warp"] = {"xs": [r3(x) for x in xs], "ys": [r3(y) for y in ys]}
    C["D_real"] = Dr
    out = np.zeros(int(Dr * 48000) + 48000, dtype=np.float32)
    for n, c in zip(news, clips):
        c48 = np.interp(np.arange(0, len(c), sr / 48000), np.arange(len(c)), c).astype(np.float32)
        i = int((n + LEAD) * 48000); out[i:i + len(c48)] += c48[: len(out) - i]
    out = out[: int(Dr * 48000)]
    out *= 0.89 / max(1e-6, np.abs(out).max())
    sf.write(wav, out, 48000)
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
    print(json.dumps({"D": Dr, "words": sum(len(l["text"].split()) for l in C["vo"]), "lines": C["vo_timing"]}))

if __name__ == "__main__":
    a = sys.argv
    if len(a) < 5: raise SystemExit(__doc__)
    main(a[1], a[2], a[3], a[4], a[5] if len(a) > 5 else os.path.expanduser("~/tts"))
