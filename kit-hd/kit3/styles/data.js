// =====================================================================================================
// STYLE: Data Story (content-driven, kit v3, vertical 720x1280)
// A calm, editorial data explainer: deep ink, one accent per idea (coral, teal, sand), numbers that count,
// a line that draws itself through real points, bars that grow, a comparison and a plain-language takeaway.
// =====================================================================================================
const C = { bg: '#0f141c', ink: '#eef1f5', mute: '#7d8796', faint: '#667183', grid: 'rgba(238,241,245,0.07)', coral: '#ff6b5b', teal: '#3cc6b8', sand: '#f2c14e' };
const HEAD = (px, w = 800) => `${w} ${px}px "Archivo", system-ui, sans-serif`, MONO = (px, w = 500) => `${w} ${px}px "IBM Plex Mono", ui-monospace, monospace`;
const TL = makeTL(CONTENT);
const CAP = { y: 930, font: HEAD(44), fg: C.ink, hi: C.sand, stroke: 'rgba(15,20,28,0.92)', sw: 10 };
const words = (s) => String(s || '').split(/\s+/).filter(Boolean);
const fmtNum = (v, o = {}) => (o.prefix || '') + Number(v).toLocaleString('en-GB', { minimumFractionDigits: o.decimals || 0, maximumFractionDigits: o.decimals || 0 }) + (o.suffix || '');
const fitFont = (c, s, px, maxW, mk = HEAD) => { let p = px; while (p > 24 && textW(c, s, mk(p)) > maxW) p -= 2; return mk(p); };
const HK = CONTENT.hook || { value: 0 };
const hookVal = (t) => { const e = ez.outExpo(span(t, TL.hook.count[0], TL.hook.count[1])), v = HK.value * e, d = HK.decimals || 0, q = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, Math.abs(HK.value)))) - 2)); return d ? v : Math.round(v / q) * q; };
// ---------- chart geometry (line) ----------
const LN = CONTENT.line ? Object.assign({ y: [0, null] }, CONTENT.line) : null;
const PTS = LN ? LN.points.slice().sort((a, b) => a[0] - b[0]) : [];
const XR = LN ? (LN.x || [PTS[0][0], PTS[PTS.length - 1][0]]) : [0, 1], YR = LN ? [LN.y[0] || 0, LN.y[1] || Math.max(...PTS.map((p) => p[1])) * 1.08] : [0, 1];
const CX0 = 96, CX1 = 650, CY0 = 400, CY1 = 820;
const X = (x) => CX0 + (x - XR[0]) / (XR[1] - XR[0]) * (CX1 - CX0), Y = (y) => CY1 - (y - YR[0]) / (YR[1] - YR[0]) * (CY1 - CY0);
const SLOPES = (() => { const n = PTS.length, d = [], m = []; if (n < 2) return m; for (let i = 0; i < n - 1; i++) d.push((PTS[i + 1][1] - PTS[i][1]) / (PTS[i + 1][0] - PTS[i][0])); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]); return m; })();
function valAt(x) {
  if (x <= PTS[0][0]) return PTS[0][1];
  for (let i = 0; i < PTS.length - 1; i++) { const [x0, y0] = PTS[i], [x1, y1] = PTS[i + 1]; if (x <= x1) { const h = x1 - x0, s = (x - x0) / h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * y0 + (s3 - 2 * s2 + s) * h * SLOPES[i] + (-2 * s3 + 3 * s2) * y1 + (s3 - s2) * h * SLOPES[i + 1]; } }
  return PTS[PTS.length - 1][1];
}
const xAtT = (t) => lerp(PTS.length ? PTS[0][0] : 0, PTS.length ? PTS[PTS.length - 1][0] : 1, ez.inout3(span(t, TL.line ? TL.line.draw[0] : 0, TL.line ? TL.line.draw[1] : 1)));
function inverseX(bx) { let lo = 0, hi = TL.line.draw[1] - TL.line.draw[0]; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (xAtT(TL.line.draw[0] + m) < bx) lo = m; else hi = m; } return TL.line.draw[0] + hi; }
const ticks = (lo, hi, n = 4) => { const raw = (hi - lo) / n, p = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw); const o = []; for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) o.push(+v.toFixed(10)); return o; };
// ---------- frame pieces ----------
// deep studio backdrop: drifting colour light, a perspective floor grid running towards the viewer and floating motes
function background(c, t) {
  c.fillStyle = lg(c, 0, 0, 0, H, [[0, '#0a0e18'], [0.55, '#121a2b'], [1, '#070a12']]); c.fillRect(0, 0, W, H);
  const glow = (x, y, r, col) => { c.fillStyle = rg(c, x, y, 0, r, [[0, `rgba(${col},0.3)`], [0.45, `rgba(${col},0.1)`], [1, `rgba(${col},0)`]]); c.fillRect(0, 0, W, H); };
  glow(120 + Math.sin(t * 0.35) * 90, 260 + Math.cos(t * 0.27) * 60, 560, '255,107,91'); glow(650 + Math.cos(t * 0.3) * 80, 720 + Math.sin(t * 0.22) * 90, 600, '60,198,184'); glow(360 + Math.sin(t * 0.18) * 160, 1120, 520, '110,120,255');
  const hz = 880; c.save(); c.lineWidth = 1.2;
  for (let i = -12; i <= 12; i++) { c.strokeStyle = lg(c, 0, hz, 0, H, [[0, 'rgba(150,180,255,0)'], [1, 'rgba(150,180,255,0.16)']]); c.beginPath(); c.moveTo(W / 2 + i * 22, hz); c.lineTo(W / 2 + i * 190, H); c.stroke(); }
  for (let i = 0; i < 12; i++) { const u = ((i + (t * 0.45) % 1) / 12), y = hz + u * u * (H - hz); c.strokeStyle = `rgba(150,180,255,${0.17 * u})`; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  c.restore();
  const r = rng('motes'); for (let i = 0; i < 55; i++) { const z = r(), x = (r() * W + Math.sin(t * 0.4 + i) * 14 + W) % W, y = (r() * H - t * (6 + z * 22) + H * 8) % H, rad = 1 + z * z * 9; c.fillStyle = rg(c, x, y, 0, rad, [[0, `rgba(210,225,255,${0.34 - z * 0.24})`], [1, 'rgba(210,225,255,0)']]); c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); }
}
function tag(c, s, x, y, t0, t, col = C.coral, a = 'left') { c.save(); c.globalAlpha *= span(t, t0, t0 + 0.3); txt(c, String(s || '').toUpperCase(), x, y, { f: MONO(22, 600), c: col, ls: 4, a }); c.restore(); }
function camZ(c, t, a, b) { const z = 1 + 0.025 * ez.inout3(span(t, a, b)); cam(c, W / 2, H / 2, z); }
function headline(c, lines, t0, t, y = 276) { (Array.isArray(lines) ? lines : [lines]).forEach((ln, li) => { const ws = words(ln), F = fitFont(c, ln, 54, 620); wordLine(c, ws.map((w, i) => [w, t0 + li * 0.18 + i * 0.06]), 50, y + li * 62, F, C.ink, t); }); }
function pillB(c, x0, x1, y, font, p, color, pad = 14) { if (p <= 0) return; const px = pxOf(font); c.save(); c.fillStyle = color; rr(c, x0 - pad, y - px * 0.88, (x1 - x0 + pad * 2) * ez.outExpo(p), px * 1.12, px * 0.26); c.fill(); c.restore(); }
function sceneHook(c, t) {
  const Hk = TL.hook, sh = Hk.shrink ? ez.inout3(span(t, Hk.shrink[0], Hk.shrink[1])) : 0, full = fmtNum(HK.value, HK), F = fitFont(c, full, 124, 640), fw = textW(c, full, F), str = fmtNum(hookVal(t), HK);
  c.save(); c.globalAlpha = Hk.shrink ? 1 - span(t, Hk.shrink[0] - 0.3, Hk.shrink[0]) : 1; tag(c, HK.tag, W / 2, 500, Hk.tag, t, C.coral, 'center'); c.restore();
  { const s = lerp(1, 0.26, sh), cx = lerp(W / 2, 660 - fw * 0.26 / 2, sh), cy = lerp(630, 342, sh);
    c.save(); c.translate(cx, cy); c.scale(s, s); txt(c, str, 0, 0, { f: F, c: C.ink, a: 'center', glow: sh < 1 ? `rgba(255,107,91,${0.3 * (1 - sh)})` : null, gb: 40 }); c.restore(); }
  if (HK.sub && t > Hk.sub) { c.save(); c.globalAlpha = span(t, Hk.sub, Hk.sub + 0.4) * (Hk.shrink ? 1 - span(t, Hk.shrink[0] - 0.2, Hk.shrink[0] + 0.1) : 1);
    const subs = Array.isArray(HK.sub) ? HK.sub : [HK.sub]; subs.forEach((s, i) => rise(c, s, W / 2, 712 + i * 40, fitFont(c, s, 28, 640, MONO), C.mute, Hk.sub + i * 0.1, t, { a: 'center' })); c.restore(); }
}
function sceneLine(c, t) {
  sceneHook(c, t); const L = TL.line; if (t < L.axes[0]) return;
  c.save(); camZ(c, t, L.axes[0], (TL.cuts[0] || { t: TL.D }).t);
  tag(c, LN.tag, 50, 212, L.title, t); headline(c, LN.title, L.title, t);
  const ax = ez.outExpo(span(t, L.axes[0], L.axes[1])), yt = LN.yTicks || ticks(YR[0], YR[1]).filter((v) => v > YR[0]), yf = LN.yFmt || '{v}';
  yt.forEach((v, i) => { const a = span(t, L.axes[0] + i * 0.06, L.axes[0] + 0.3 + i * 0.06); c.strokeStyle = C.grid; c.lineWidth = 1; c.beginPath(); c.moveTo(CX0, Y(v)); c.lineTo(CX0 + (CX1 - CX0) * ax, Y(v)); c.stroke(); txt(c, yf.replace('{v}', Number(v).toLocaleString('en-GB')), CX0 - 12, Y(v) + 6, { f: MONO(18), c: C.faint, a: 'right', alpha: a }); });
  c.strokeStyle = 'rgba(238,241,245,0.3)'; c.lineWidth = 2; c.beginPath(); c.moveTo(CX0, CY1); c.lineTo(CX0 + (CX1 - CX0) * ax, CY1); c.stroke();
  (LN.xTicks || ticks(XR[0], XR[1], 3)).forEach((v, i) => txt(c, String(v), X(v), CY1 + 32, { f: MONO(18), c: C.faint, a: 'center', alpha: span(t, L.axes[0] + 0.2 + i * 0.05, L.axes[0] + 0.5 + i * 0.05) }));
  if (t > L.draw[0]) {
    const xx = xAtT(t), pts = [], st = (XR[1] - XR[0]) / 300; for (let x = PTS[0][0]; x < xx; x += st) pts.push([X(x), Y(valAt(x))]); pts.push([X(xx), Y(valAt(xx))]);
    c.fillStyle = lg(c, 0, CY0, 0, CY1, [[0, 'rgba(255,107,91,0.28)'], [1, 'rgba(255,107,91,0)']]); c.beginPath(); c.moveTo(pts[0][0], CY1); pts.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(pts[pts.length - 1][0], CY1); c.closePath(); c.fill();
    c.lineJoin = 'round'; c.lineCap = 'round'; for (const [col, wd, bl] of [[C.coral, 8, 26], ['#ffd3cc', 2.5, 0]]) { c.save(); c.strokeStyle = col; c.lineWidth = wd; c.shadowColor = C.coral; c.shadowBlur = bl * HD; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.restore(); }
    const sp = L.span ? span(t, L.span[0], L.span[1]) : 0;
    if (sp > 0) { const [a, b] = LN.span, e = lerp(a, b, ez.inout3(sp)); c.save(); c.strokeStyle = C.sand; c.lineWidth = 7; c.shadowColor = 'rgba(242,193,78,0.6)'; c.shadowBlur = 18; c.beginPath(); for (let x = a; x <= e; x += st) { const P = [X(x), Y(valAt(x))]; x === a ? c.moveTo(...P) : c.lineTo(...P); } c.stroke(); c.restore(); }
    (LN.milestones || []).forEach((m) => { if (xx < m.x) return; const pt = inverseX(m.x), s = ez.back(span(t, pt, pt + 0.3), 2.4), my = m.y == null ? valAt(m.x) : m.y, inSpan = sp > 0 && LN.span && m.x >= LN.span[0] && m.x <= LN.span[1];
      c.save(); c.translate(X(m.x), Y(my)); c.scale(s, s); c.fillStyle = C.bg; c.strokeStyle = inSpan ? C.sand : C.coral; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); c.stroke(); c.restore();
      if (m.label) { const side = m.side || (X(m.x) > W / 2 ? 1 : -1); txt(c, m.label, X(m.x) + (side > 0 ? -16 : 12), Y(my) - 20, { f: MONO(20, 600), c: C.ink, a: side > 0 ? 'right' : 'left', alpha: span(t, pt + 0.1, pt + 0.4), st: C.bg, sw: 6 }); } });
    if (xx < PTS[PTS.length - 1][0]) { const hx = X(xx), hy = Y(valAt(xx)); c.fillStyle = rg(c, hx, hy, 0, 30, [[0, 'rgba(255,107,91,0.6)'], [1, 'rgba(255,107,91,0)']]); c.beginPath(); c.arc(hx, hy, 30, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(hx, hy, 6, 0, TAU); c.fill(); }
    if (L.note && t > L.note) { const e = ez.outExpo(span(t, L.note, L.note + 0.5)), nx = LN.note.x == null ? 120 : LN.note.x, ny = LN.note.y == null ? 470 : LN.note.y; c.save(); c.globalAlpha = e; c.translate(0, (1 - e) * 14); txt(c, LN.note.big, nx, ny, { f: HEAD(46), c: C.sand }); if (LN.note.small) txt(c, LN.note.small, nx, ny + 38, { f: MONO(22), c: C.ink }); c.restore(); }
  }
  c.restore();
}
const BR = CONTENT.bars, NB = BR ? BR.items.length : 0, BMAX = BR ? Math.max(...BR.items.map((b) => b.value)) : 1;
const BW = NB ? Math.min(110, 540 / NB - 16) : 0, BX = (i) => 70 + (580 / NB) * (i + 0.5) - BW / 2, BBASE = 820, BSC = 380 / BMAX;
const barT = (i) => TL.bars.bar0 + i * TL.bars.gap;
function sceneBars(c, t) {
  const B = TL.bars; camZ(c, t, B.title - 0.5, B.ringNote + 1.4);
  tag(c, BR.tag, 50, 212, B.title - 0.1, t); headline(c, BR.title, B.title, t);
  c.strokeStyle = 'rgba(238,241,245,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(50, BBASE); c.lineTo(50 + 620 * ez.outExpo(span(t, B.base[0], B.base[1])), BBASE); c.stroke();
  BR.items.forEach((it, i) => {
    const t0 = barT(i), p = ez.outExpo(span(t, t0, t0 + 0.55)), x = BX(i), h = it.value * BSC * p; if (p <= 0) return;
    { const [hi, lo] = i === BR.key ? ['#ffe09a', '#b8801f'] : i === 0 ? ['#ff9a8d', '#a8352c'] : ['#7be8dc', '#146e68']; c.save(); if (i === BR.key) { c.shadowColor = C.sand; c.shadowBlur = 28 * HD; } c.fillStyle = lg(c, 0, BBASE - h, 0, BBASE, [[0, hi], [1, lo]]); rr(c, x, BBASE - h, BW, h, [10, 10, 0, 0]); c.fill(); c.restore();
      c.fillStyle = 'rgba(255,255,255,0.2)'; rr(c, x + 6, BBASE - h + 6, BW * 0.18, Math.max(0, h - 12), 6); c.fill();
      c.fillStyle = lg(c, 0, BBASE, 0, BBASE + 22, [[0, 'rgba(255,255,255,0.12)'], [1, 'rgba(255,255,255,0)']]); c.fillRect(x, BBASE + 1, BW, Math.min(22, h)); }
    const vf = fmtNum(it.value * p, BR), F = fitFont(c, fmtNum(it.value, BR), 30, BW + 30, (px) => MONO(px, 600));
    txt(c, vf, x + BW / 2, BBASE - h - 14, { f: F, c: C.ink, a: 'center', alpha: span(t, t0 + 0.2, t0 + 0.45) });
    txt(c, it.label, x + BW / 2, BBASE + 38, { f: fitFont(c, it.label, 24, 580 / NB - 6, MONO), c: C.mute, a: 'center', alpha: span(t, t0 + 0.2, t0 + 0.45) });
  });
  if (BR.key != null) { const r = span(t, B.ring, B.ring + 0.45), kx = BX(BR.key) + BW / 2, ky = BBASE - BR.items[BR.key].value * BSC - 34;
    if (r > 0) { c.strokeStyle = C.sand; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(kx, ky, 54, -Math.PI / 2, -Math.PI / 2 + TAU * ez.outExpo(r)); c.stroke(); }
    if (BR.keyNote && t > B.ringNote) { const e = ez.outExpo(span(t, B.ringNote, B.ringNote + 0.5)), F = fitFont(c, BR.keyNote, 24, 600, MONO); const nx = clamp(kx, 60 + textW(c, BR.keyNote, F) / 2, 660 - textW(c, BR.keyNote, F) / 2); txt(c, BR.keyNote, nx, Math.max(380, ky - 76) + (1 - e) * 12, { f: F, c: C.sand, a: 'center', alpha: e }); } }
}
function cmpCard(c, x, y, card, col, t0, t) {
  const e = ez.outExpo(span(t, t0, t0 + 0.55)); if (e <= 0) return; c.save(); c.globalAlpha = e; c.translate(0, (1 - e) * 40);
  c.save(); c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 40 * HD; c.shadowOffsetY = 18 * HD; c.fillStyle = lg(c, x, y, x + 300, y + 330, [[0, 'rgba(60,72,104,0.82)'], [1, 'rgba(22,28,44,0.82)']]); rr(c, x, y, 300, 330, 24); c.fill(); c.restore(); c.strokeStyle = lg(c, x, y, x + 300, y + 330, [[0, 'rgba(255,255,255,0.4)'], [0.5, 'rgba(255,255,255,0.06)'], [1, col]]); c.lineWidth = 1.5; rr(c, x, y, 300, 330, 24); c.stroke();
  txt(c, String(card.label || '').toUpperCase(), x + 26, y + 52, { f: fitFont(c, String(card.label || '').toUpperCase(), 22, 250, (px) => MONO(px, 600)), c: C.mute, ls: 3 });
  const full = fmtNum(card.value, card), F = fitFont(c, full, 120, 256); txt(c, fmtNum(card.value * ez.out3(span(t, t0 + 0.1, t0 + 0.8)), card), x + 22, y + 220, { f: F, c: col });
  txt(c, card.unit || '', x + 28, y + 280, { f: fitFont(c, card.unit || '', 28, 250, MONO), c: C.ink }); c.restore();
}
function sceneCmp(c, t) {
  const K = TL.cmp, M = CONTENT.cmp; camZ(c, t, K.a - 0.5, K.sub + 1.4);
  if (M.tag) tag(c, M.tag, W / 2, 300, K.a - 0.1, t, C.coral, 'center');
  cmpCard(c, 46, 350, M.a, C.coral, K.a, t); cmpCard(c, 374, 350, M.b, C.sand, K.b, t);
  const k = span(t, K.x[0], K.x[1]); if (k > 0 && M.mult) { const m = /^([\d.,]+)(.*)$/.exec(String(M.mult)), target = m ? parseFloat(m[1].replace(/,/g, '')) : null, dec = m && m[1].includes('.') ? m[1].split('.')[1].length : 0;
    const shown = target == null ? M.mult : (Math.max(dec ? 0 : 1, target * ez.out3(k))).toFixed(dec) + m[2], pp = t > K.x[1] ? 1 + 0.12 * Math.sin(Math.PI * span(t, K.x[1], K.x[1] + 0.25)) : 1;
    c.save(); c.translate(W / 2, 820); c.scale(pp, pp); txt(c, shown, 0, 0, { f: HEAD(110), c: C.sand, a: 'center', glow: 'rgba(242,193,78,0.45)', gb: 36, alpha: Math.min(1, k * 3) }); c.restore(); }
  if (M.sub && t > K.sub) txt(c, M.sub, W / 2, 872, { f: MONO(26), c: C.ink, a: 'center', alpha: ez.outExpo(span(t, K.sub, K.sub + 0.4)) });
}
function sceneTake(c, t) {
  const K = TL.take, T0 = CONTENT.take; camZ(c, t, K.w1[0] - 0.5, TL.D);
  const l1 = words(T0.line1), l2 = words(T0.line2), F = HEAD(Math.min(84, ...[T0.line1, T0.line2].map((s) => { let p = 84; while (p > 40 && textW(c, s, HEAD(p)) > 640) p -= 2; return p; })));
  wordLine(c, l1.map((w, i) => [w, K.w1[i]]), W / 2, 520, F, C.ink, t, { a: 'center' });
  const p = span(t, K.pill, K.pill + 0.4), from = T0.pillFrom == null ? Math.max(0, l2.length - 2) : T0.pillFrom, on = p > 0.6;
  const b = wordLine(c, l2.map((w, i) => [w, K.w2[i], i >= from && on ? C.bg : null]), W / 2, 520 + pxOf(F) * 1.2, F, C.ink, t, { a: 'center' });
  if (p > 0) { pillB(c, b[from].x, b[b.length - 1].x + b[b.length - 1].w, b[from].y, F, p, C.sand, 16); for (let i = from; i < l2.length; i++) rise(c, l2[i], b[i].x, b[i].y, F, C.bg, K.w2[i], t); }
  if (T0.note && t > K.note) { const e = ez.outExpo(span(t, K.note, K.note + 0.5)); txt(c, T0.note, W / 2, 520 + pxOf(F) * 2.4 + (1 - e) * 14, { f: fitFont(c, T0.note, 24, 640, MONO), c: C.mute, a: 'center', alpha: e }); }
}
const SCN = { hook: sceneHook, line: sceneLine, bars: sceneBars, cmp: sceneCmp, take: sceneTake };
const SCENES = TL.scenes.map((k) => SCN[k]);
function source(c, t) { if (CONTENT.source) txt(c, 'Source: ' + CONTENT.source, 50, 1004, { f: fitFont(c, 'Source: ' + CONTENT.source, 17, 620, MONO), c: '#8591a6', alpha: 0.9 * span(t, 0.4, 1.0) }); }
function styleFrame(ctx, t) {
  composite(ctx, t, SCENES, TL.cuts, background); bloom(ctx, 0.3, 0.72); source(ctx, t);
  ctx.fillStyle = rg(ctx, W / 2, H / 2, 420, 900, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.3)']]); ctx.fillRect(0, 0, W, H);
}
// ---------- sound: low thoughtful pad with a soft pulse, ticks, pentatonic plucks, swipes, whooshes, a boom for the big number ----------
function styleBed(k, D) {
  const a = warpF(TL.line ? TL.line.draw[0] : (TL.bars ? TL.bars.bar0 : 3)), b = warpF(TL.take.w1[0]);
  padBed(k, 0.1, D - 0.2, { bpm: 84, cut: 1100, chords: [['A2', 'E3', 'G3', 'C4'], ['F2', 'C3', 'E3', 'A3'], ['C3', 'G3', 'B3', 'E4'], ['G2', 'D3', 'F#3', 'B3']], hats: [a, b], kick: [warpF(TL.cuts[0] ? TL.cuts[0].t : a), b] });
}
function styleScore(k) {
  const Hk = TL.hook, rise1 = (t, g = 1, pan = 0) => { k.voice(t, { f: [[0, 600], [0.05, 900]], dur: 0.08, gain: 0.06 * g, pan, soft: true }); k.hiss(t, { dur: 0.012, filter: 'highpass', ff: 5500, gain: 0.04 * g, pan, soft: true }); };
  const pluck = (t, f, g = 1, pan = 0) => { k.voice(t, { type: 'triangle', f, dur: 0.7, gain: 0.09 * g, a: 0.003, verb: 0.35, pan }); k.voice(t, { f: f * 2, dur: 0.3, gain: 0.03 * g, a: 0.002, pan }); };
  const swipe = (t, pan = 0) => { k.hiss(t, { dur: 0.26, filter: 'bandpass', ff: [[0, 2000], [0.24, 5600]], q: 1.2, gain: 0.12, a: 0.08, pan }); k.voice(t + 0.12, { f: 'B5', dur: 0.6, gain: 0.05, verb: 0.35, pan }); };
  const scale = [196, 220, 247, 294, 330, 392, 440, 494, 587, 659, 784, 880];
  k.play('tick', Hk.tag, { f: 3400, gain: 0.3, soft: true });
  { let last = -1; for (let t = Hk.count[0]; t <= Hk.count[1]; t += 1 / 30) { const v = Math.floor(40 * hookVal(t) / Math.max(1e-9, HK.value)); if (v !== last) { k.play('tick', t, { f: 1800 + v * 50, gain: 0.32, soft: true }); last = v; } } }
  k.play('pop', Hk.count[1], { f: 620, gain: 0.5 }); k.voice(Hk.count[1] + 0.02, { f: 'A5', dur: 1.2, gain: 0.05, a: 0.003, verb: 0.45 });
  if (HK.sub) rise1(Hk.sub, 0.7);
  if (TL.line) { const L = TL.line; k.play('whoosh', Hk.shrink[0], { dur: 0.6, gain: 0.35, dir: 1, top: 1800 });
    for (let i = 0; i < 5; i++) rise1(L.title + i * 0.06, 0.8, -0.4);
    k.hiss(L.draw[0], { color: 'pink', dur: L.draw[1] - L.draw[0], filter: 'bandpass', ff: [[0, 300], [3.4, 1400]], q: 1.2, gain: 0.04, a: 1.2, pan: [-0.5, 0.6], soft: true });
    (LN.milestones || []).forEach((m, i) => pluck(inverseX(m.x), scale[(i + 1) % scale.length], 1, -0.6 + i * 0.17));
    if (L.span) swipe(L.span[0], 0.2); if (L.note) k.play('pop', L.note, { f: 700, gain: 0.4 }); }
  TL.cuts.forEach((ct, i) => k.play('whoosh', ct.t, { dur: 0.5, gain: 0.45, dir: i % 2 ? -1 : 1, top: 2000 + i * 200 }));
  if (TL.bars) { const B = TL.bars; for (let i = 0; i < 5; i++) rise1(B.title + i * 0.06, 0.8);
    BR.items.forEach((it, i) => pluck(barT(i) + 0.03, 196 * Math.pow(2, (it.value / BMAX) * 1.6), 1.1, -0.6 + i * 1.2 / Math.max(1, NB - 1)));
    if (BR.key != null) { swipe(B.ring, 0.4); k.play('tick', B.ringNote, { f: 3000, gain: 0.3, soft: true }); } }
  if (TL.cmp) { const K = TL.cmp; k.play('pop', K.a + 0.05, { f: 520, gain: 0.45, pan: -0.5 }); k.play('pop', K.b + 0.05, { f: 780, gain: 0.45, pan: 0.5 });
    for (let i = 1; i <= 10; i++) k.play('tick', K.x[0] + (i / 10) * (K.x[1] - K.x[0]) * 0.8, { f: 2000 + i * 160, gain: 0.35, soft: true });
    k.play('boom', K.x[1], { gain: 0.5 }); k.voice(K.x[1] + 0.02, { f: 'E6', dur: 1.2, gain: 0.05, a: 0.003, verb: 0.45 }); }
  const T = TL.take; T.w1.concat(T.w2).forEach((t) => rise1(t)); swipe(T.pill, 0);
  ['A3', 'E4', 'G4', 'C5', 'E5'].forEach((n, i) => k.voice(T.pill + 0.18 + i * 0.07, { f: n, dur: 2.0, gain: 0.045, a: 0.01, verb: 0.45, pan: (i - 2) * 0.22 }));
  if (CONTENT.take.note) rise1(T.note, 0.6);
}
