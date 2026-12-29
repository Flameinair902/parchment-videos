// =====================================================================================================
// REEL LAYER (kit v3): voiceover time-warp, burned-in captions and the explainer/score wrappers.
// The style draws in "story time" s (its own TL). voice.py writes CONTENT.warp so that every narrated beat
// lands on its line; the picture is shown at real time t = warp(s) and the score is warped the same way.
// =====================================================================================================
const WARP = CONTENT.warp && CONTENT.warp.xs && CONTENT.warp.xs.length > 1 ? CONTENT.warp : { xs: [0, 1], ys: [0, 1] };
function warpMap(v, A, B) {
  if (v <= A[0]) return B[0] + (v - A[0]);
  for (let i = 0; i < A.length - 1; i++) if (v <= A[i + 1]) { const u = (v - A[i]) / Math.max(1e-9, A[i + 1] - A[i]); return B[i] + (B[i + 1] - B[i]) * u; }
  return B[B.length - 1] + (v - A[A.length - 1]);
}
const warpF = (s) => warpMap(s, WARP.xs, WARP.ys), warpInv = (t) => warpMap(t, WARP.ys, WARP.xs);
const REAL_D = CONTENT.D_real || TL.D;
const POSTER_REAL = warpF(TL.poster == null ? Math.min(TL.D - 1, 6) : TL.poster);
const VO_WORDS = CONTENT.vo_words || [];
const CAPCFG = Object.assign({ y: 930, font: '700 46px "Space Grotesk", system-ui, sans-serif', fg: '#ffffff', hi: '#ffcf8a', stroke: 'rgba(0,0,0,0.85)', sw: 10, upper: true, maxW: 600, maxWords: 4, bg: null }, typeof CAP === 'object' ? CAP : {});
// story-time ranges where captions hide (cards that carry the same words)
const capHidden = (s) => (TL.capHide || []).some(([a, b]) => s >= a && s < b);
function drawCaptions(c, t, s) {
  if (!VO_WORDS.length || capHidden(s)) return;
  let j = -1; for (let i = 0; i < VO_WORDS.length; i++) { if (VO_WORDS[i][1] <= t) j = i; else break; }
  if (j < 0) return;
  const li = VO_WORDS[j][3], line = VO_WORDS.filter((w) => w[3] === li), lastEnd = line[line.length - 1][2];
  if (t > lastEnd + 0.35) return;
  // chunk the line into groups that fit, then show the chunk holding the current word
  const F = CAPCFG.font, chunks = []; let cur = [];
  for (const w of line) { const test = cur.concat([w]).map((x) => x[0]).join(' '); if (cur.length && (cur.length >= CAPCFG.maxWords || textW(c, CAPCFG.upper ? test.toUpperCase() : test, F) > CAPCFG.maxW)) { chunks.push(cur); cur = []; } cur.push(w); }
  if (cur.length) chunks.push(cur);
  const ch = chunks.find((k) => k.includes(VO_WORDS[j])) || chunks[chunks.length - 1];
  const words = ch.map((w) => (CAPCFG.upper ? w[0].toUpperCase() : w[0])), ws = words.map((w) => textW(c, w, F)), sp = textW(c, ' ', F), tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  const p = ez.back(span(t, ch[0][1], ch[0][1] + 0.18), 2.2), sc = 0.86 + 0.14 * p;
  c.save(); c.translate(W / 2, CAPCFG.y); c.scale(sc, sc); c.globalAlpha = Math.min(1, p * 1.5);
  if (CAPCFG.bg) { const px = pxOf(F); rr(c, -tot / 2 - 22, -px * 0.95, tot + 44, px * 1.35, 16); c.fillStyle = CAPCFG.bg; c.fill(); }
  let x = -tot / 2;
  words.forEach((w, i) => { const on = ch[i] === VO_WORDS[j]; txt(c, w, x, 0, { f: F, c: on ? CAPCFG.hi : CAPCFG.fg, st: CAPCFG.stroke, sw: CAPCFG.sw }); x += ws[i] + sp; });
  c.restore();
}
function explainer(ctx, t) { const s = warpInv(t); styleFrame(ctx, s); if (!window.__poster) drawCaptions(ctx, t, s); }
// beds run in real time; story events are warped onto the narration
function scoreSound(k) {
  if (typeof styleBed === 'function') styleBed(gainKit(k, 2.0), REAL_D);
  const kw = Object.assign({}, k, { play: (n, t, o) => k.play(n, warpF(t), o), voice: (t, p) => k.voice(warpF(t), p), hiss: (t, p) => k.hiss(warpF(t), p) });
  styleScore(gainKit(kw, 2.0));
}
