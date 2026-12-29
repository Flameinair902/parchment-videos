// =====================================================================================================
// STYLE: Parchment Map v2  (content-driven build, tuned for Reels retention)
// An aged ink map; the camera follows a marker (ship, turtle, bird, bottle, pin) as its red route draws
// itself, with typewriter date stamps, a live distance odometer and burned-in word-by-word captions.
// v2: hook on screen from frame 0, camera zooms (close open, follow, wide reveal at the end), stamp
// punch-ins, everything inside the Reels safe zone (no text in the top ~150 px, bottom ~280 px or the
// right-hand button column). Coastlines are real (Natural Earth 1:50m via world-atlas).
// =====================================================================================================
const CONTENT = JSON.parse(document.getElementById('content').textContent);
const LAND = JSON.parse(document.getElementById('land').textContent).map((poly) => {   // unwrap rings cut at ±180 (Eurasia, Wrangel) so no stray lines cross the map
  if (!poly.some((q, k) => k && Math.abs(q[0] - poly[k - 1][0]) > 180)) return poly;
  let sh = 0; const u = poly.map((q, k) => { if (k) { const d = q[0] - poly[k - 1][0]; if (d > 180) sh -= 360; else if (d < -180) sh += 360; } return [q[0] + sh, q[1]]; });
  if (Math.abs(u[u.length - 1][0] - u[0][0]) > 180) return poly;
  const lo = Math.min(...u.map((q) => q[0])), k = lo < -180 ? 360 : 0; return k ? u.map((q) => [q[0] + k, q[1]]) : u; });   // rings around a pole (Antarctica) stay as they are
const C = { paper0: '#efdcb2', paper1: '#dfc28a', ink: '#5a3a1c', red: '#a3261c', title: '#3b2412', cream: 'rgba(255,248,230,0.96)' };
const SERIF = (px, it = '') => `${it} 900 ${px}px "Playfair Display", Georgia, serif`, TYPE = (px) => `400 ${px}px "Special Elite", "Courier New", monospace`;
const ROUTE = CONTENT.route;                       // [lon (continuous, may pass ±180), lat, arrival time]
const STAMPS = CONTENT.stamps.map((s) => [s.t, s.date, s.text, s]);
const TL = { D: CONTENT.D, title: [-0.45, -0.3], count: CONTENT.counter ? CONTENT.counter.t : null, take: CONTENT.take.t };
const SC = CONTENT.scale || 5.2;
const MARKER = CONTENT.marker || 'ship';
// layout (720x1280 canvas = 1080x1920 Reel): safe area is y 150..1000, x 30..640 below y 700
const Y = { t1: 196, t2: 282, sub: 326, band: 380, odo: 372, stampMin: 470, stampMax: 700, ship: 600, card: 716, cardH: 160, cap: 952 };
const MIDLAT = (Math.max(...ROUTE.map((r) => r[1])) + Math.min(...ROUTE.map((r) => r[1]))) / 2;
const KX = CONTENT.kx != null ? CONTENT.kx : SC >= 10 ? Math.cos(MIDLAT * Math.PI / 180) : 1;
let RES = 1.5;                                      // map layer resolution; raised for full HD below
const PADX = W * 0.85 / (SC * KX) + 8, PADT = 900 / SC, PADB = 900 / SC;
const LON0 = Math.min(...ROUTE.map((r) => r[0])) - PADX, LON1 = Math.max(...ROUTE.map((r) => r[0])) + PADX;
const LAT0 = Math.max(...ROUTE.map((r) => r[1])) + PADT, LAT1 = Math.min(...ROUTE.map((r) => r[1])) - PADB;
const mx = (lon) => (lon - LON0) * SC * KX, my = (lat) => (LAT0 - lat) * SC;   // map px (1x)
const MAPW = Math.ceil((LON1 - LON0) * SC * KX), MAPH = Math.ceil((LAT0 - LAT1) * SC);
RES = Math.min(2.25, Math.sqrt(36e6 / (MAPW * MAPH)));
let MAPL = null;
// shaded relief from a real elevation map, as dark/light ink over the land
function reliefLayer() {
  const img = TEXIMG.topo, src = CM.layer(img.naturalWidth, img.naturalHeight), sx = src.getContext('2d'); sx.drawImage(img, 0, 0);
  const TW = src.width, TH = src.height, E = sx.getImageData(0, 0, TW, TH).data;
  const el = (lon, lat) => { const x = (((lon + 180) / 360 * TW - 0.5) % TW + TW) % TW, y = clamp((90 - lat) / 180 * TH - 0.5, 0, TH - 1.001), x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, x1 = (x0 + 1) % TW, y1 = Math.min(TH - 1, y0 + 1), v = (i, j) => E[(j * TW + i) * 4]; return lerp(lerp(v(x0, y0), v(x1, y0), fx), lerp(v(x0, y1), v(x1, y1), fx), fy); };
  const k = Math.min(1, 1100 / Math.max(MAPW, MAPH)), w = Math.max(2, Math.round(MAPW * k)), h = Math.max(2, Math.round(MAPH * k)), L = CM.layer(w, h), c = L.getContext('2d'), d = c.createImageData(w, h), nz = noise1('relief');
  const dl = Math.max(180 / TH, 1.2 / (SC * k));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const lon = LON0 + (i / k) / (SC * KX), lat = LAT0 - (j / k) / SC, e = el(lon, lat);
    const gx = el(lon + dl, lat) - el(lon - dl, lat), gy = el(lon, lat + dl) - el(lon, lat - dl), shade = clamp((gx - gy) * 0.085, -1, 1), hi = clamp(e / 150), q = (j * w + i) * 4;
    const dark = Math.max(0, shade) * 0.62 + hi * 0.3, light = Math.max(0, -shade) * 0.6;
    if (dark >= light) { d.data[q] = 96; d.data[q + 1] = 58; d.data[q + 2] = 24; d.data[q + 3] = clamp(dark - light) * 255; } else { d.data[q] = 255; d.data[q + 1] = 246; d.data[q + 2] = 214; d.data[q + 3] = clamp(light - dark) * 255; }
  }
  c.putImageData(d, 0, 0); return L;
}
function buildMap() {
  MAPL = CM.layer(Math.ceil(MAPW * RES), Math.ceil(MAPH * RES));
  const c = MAPL.getContext('2d'), r = rng('parch'); c.scale(RES, RES);
  // sea: a cooler, aged wash
  c.fillStyle = lg(c, 0, 0, MAPW, MAPH, [[0, '#d8d0a8'], [0.5, '#c2c3a2'], [1, '#c9bc91']]); c.fillRect(0, 0, MAPW, MAPH);
  const nst = Math.round(70 * MAPW * MAPH / (2100 * 1280));
  const stains = () => { for (let i = 0; i < nst; i++) { const x = r() * MAPW, y = r() * MAPH, rad = 30 + r() * 160; c.fillStyle = rg(c, x, y, 0, rad, [[0, r() < 0.7 ? 'rgba(130,85,30,0.14)' : 'rgba(255,240,200,0.22)'], [1, 'rgba(130,85,30,0)']]); c.fillRect(x - rad, y - rad, rad * 2, rad * 2); } };
  stains();
  const step = SC < 10 ? 30 : SC < 25 ? 10 : 5;
  c.strokeStyle = 'rgba(90,58,28,0.2)'; c.lineWidth = 1;
  for (let lon = Math.ceil(LON0 / step) * step; lon <= LON1; lon += step) { c.beginPath(); c.moveTo(mx(lon), 0); c.lineTo(mx(lon), MAPH); c.stroke(); }
  for (let lat = Math.max(-90, Math.ceil(LAT1 / step) * step); lat <= Math.min(90, LAT0); lat += step) { c.beginPath(); c.moveTo(0, my(lat)); c.lineTo(MAPW, my(lat)); c.stroke(); }
  if (LAT0 > 0 && LAT1 < 0) { c.setLineDash([8, 6]); c.strokeStyle = 'rgba(163,38,28,0.3)'; c.beginPath(); c.moveTo(0, my(0)); c.lineTo(MAPW, my(0)); c.stroke(); c.setLineDash([]); }
  const jit = Math.min(2, 0.6 + SC * 0.05), shapes = [];
  for (let off = Math.floor((LON0 - 180) / 360) * 360; off <= LON1 + 180; off += 360) LAND.forEach((poly, i) => {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [lo, la] of poly) { x0 = Math.min(x0, lo + off); x1 = Math.max(x1, lo + off); y0 = Math.min(y0, la); y1 = Math.max(y1, la); }
    if (x1 < LON0 - 2 || x0 > LON1 + 2 || y1 < LAT1 - 2 || y0 > LAT0 + 2) return; const jr = rng('land' + i), fill = new Path2D(); let line = fill;
    poly.forEach(([lo, la], k) => { const x = mx(lo + off) + (jr() - 0.5) * jit, y = my(la) + (jr() - 0.5) * jit; k ? fill.lineTo(x, y) : fill.moveTo(x, y); }); fill.closePath();
    if (y0 < -83) { line = new Path2D(); let pen = false; poly.forEach(([lo, la]) => { const x = mx(lo + off), y = my(la); if (la < -83) { pen = false; return; } pen ? line.lineTo(x, y) : line.moveTo(x, y); pen = true; }); }
    shapes.push({ fill, line }); });
  c.lineJoin = 'round';
  // engraved ripples around the coasts: wide rings first, each hollowed by the next
  [[30, 0.16], [21, 0.24], [13, 0.34], [6.5, 0.48]].forEach(([wd, a]) => { c.strokeStyle = `rgba(92,74,44,${a})`; c.lineWidth = wd; shapes.forEach((q) => c.stroke(q.line)); c.strokeStyle = '#c6c4a0'; c.lineWidth = wd - 2.2; shapes.forEach((q) => c.stroke(q.line)); });
  const relief = reliefLayer();
  shapes.forEach((q) => { c.fillStyle = '#ecd59f'; c.fill(q.fill); });
  c.save(); const all = new Path2D(); shapes.forEach((q) => all.addPath(q.fill)); c.clip(all); c.imageSmoothingQuality = 'high'; c.globalAlpha = 0.68; c.drawImage(relief, 0, 0, MAPW, MAPH); c.globalAlpha = 1; stains();
  c.strokeStyle = 'rgba(150,90,35,0.2)'; c.lineWidth = 16; shapes.forEach((q) => c.stroke(q.line)); c.restore();
  c.strokeStyle = '#4a2d12'; c.lineWidth = 2.2; shapes.forEach((q) => c.stroke(q.line));
  // paper fibres
  const nf = Math.min(9000, Math.round(MAPW * MAPH / 420));
  for (let i = 0; i < nf; i++) { const x = r() * MAPW, y = r() * MAPH, a = r() * TAU, l = 2 + r() * 9; c.strokeStyle = r() < 0.5 ? 'rgba(90,58,28,0.14)' : 'rgba(255,248,225,0.3)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  c.font = 'italic 700 26px "Playfair Display", Georgia, serif'; c.textAlign = 'center'; c.strokeStyle = 'rgba(240,222,176,0.8)'; c.lineWidth = 4; c.fillStyle = 'rgba(74,45,18,0.82)';
  (CONTENT.labels || []).forEach(([s, lo, la]) => { c.strokeText(s, mx(lo), my(la)); c.fillText(s, mx(lo), my(la)); });
}
const SEG = ROUTE.map(([lo, la, tt]) => [mx(lo), my(la), tt]);
const T0 = SEG[0][2], TEND = SEG[SEG.length - 1][2];
// cumulative path length, for the odometer
const CUM = SEG.reduce((a, p, i) => (a.push(i ? a[i - 1] + Math.hypot(p[0] - SEG[i - 1][0], p[1] - SEG[i - 1][1]) : 0), a), []), TOTAL = CUM[CUM.length - 1] || 1;
function shipAt(t) { const P = SEG; if (t <= P[0][2]) return [P[0][0], P[0][1], 0, 0]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (t <= b[2]) { const u = ez.inout3((t - a[2]) / (b[2] - a[2])); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), i, u]; } } const l = P[P.length - 1]; return [l[0], l[1], P.length - 2, 1]; }
const distAt = (t) => { const [, , i, u] = shipAt(t); return (CUM[i] + ((CUM[i + 1] == null ? CUM[i] : CUM[i + 1]) - CUM[i]) * u) / TOTAL; };
// camera: [centre x, centre y in map px, zoom]; the centre is drawn at screen (W/2, Y.ship)
const BB = { x0: Math.min(...SEG.map((p) => p[0])), x1: Math.max(...SEG.map((p) => p[0])), y0: Math.min(...SEG.map((p) => p[1])), y1: Math.max(...SEG.map((p) => p[1])) };
const ZFIT = clamp(Math.min(480 / Math.max(1, BB.x1 - BB.x0), 280 / Math.max(1, BB.y1 - BB.y0)), 0.35, 1.25);
const ZIN = 1.45, REVEAL = [TEND + 1.6, TEND + 2.9];   // hold on the arrival stamp, then pull back to the whole route
const STAMP_T = STAMPS.map((s) => s[0]);
function camAt(t) {
  const [sx, sy] = shipAt(t), e = ez.inout3(span(t, 0, Math.max(0.9, T0 + 0.9)));
  let z = lerp(ZIN, 1, e) * punch(t, STAMP_T.map((s) => s + 0.15), 0.05, 0.5);
  let cx = sx, cy = sy;
  const r = ez.inout3(span(t, REVEAL[0], REVEAL[1]));
  if (r > 0) { const fx = (BB.x0 + BB.x1) / 2, fy = (BB.y0 + BB.y1) / 2 + (Y.ship - 560) / ZFIT; cx = lerp(cx, fx, r); cy = lerp(cy, fy, r); z = lerp(z, ZFIT, r); }
  return [cx, cy, z];
}
const toScreen = (x, y, cam) => [(x - cam[0]) * cam[2] + W / 2, (y - cam[1]) * cam[2] + Y.ship];
const fit = (c, s, mk, px, maxW, floor) => { let p = px; while (p > floor && textW(c, s, mk(p)) > maxW) p -= 2; return p; };
function card(c, a) { c.save(); c.globalAlpha = a; rr(c, 34, Y.card, 610, Y.cardH, 16); c.fillStyle = C.cream; c.fill(); c.strokeStyle = C.red; c.lineWidth = 3; c.stroke(); c.restore(); }
// ---------------- markers (drawn at the route head; dir = -1 when travelling west) ----------------
function marker(c, x, y, t, ang, dir) {
  const bob = Math.sin(t * 5) * 3; c.save(); c.translate(x, y);
  if (MARKER === 'ship') { c.translate(0, -26 + bob); c.rotate(Math.sin(t * 3) * 0.06); c.scale(dir, 1); c.fillStyle = '#4a2a14'; c.beginPath(); c.moveTo(-26, 0); c.lineTo(26, 0); c.lineTo(17, 12); c.lineTo(-17, 12); c.fill(); c.fillStyle = '#f7ecd2'; c.strokeStyle = '#4a2a14'; c.lineWidth = 2; c.beginPath(); c.moveTo(2, -40); c.lineTo(22, -4); c.lineTo(2, -4); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-2, -32); c.lineTo(-20, -4); c.lineTo(-2, -4); c.closePath(); c.fill(); c.stroke(); c.fillStyle = C.red; c.fillRect(1, -48, 12, 7); }
  else if (MARKER === 'turtle') { c.translate(0, -20 + bob * 0.6); c.rotate(dir > 0 ? ang : ang + Math.PI); c.scale(dir, 1); const fl = Math.sin(t * 6) * 0.35; c.fillStyle = '#6b4a22'; c.strokeStyle = '#3b2412'; c.lineWidth = 2;
    [[14, -14, -0.7 - fl], [14, 14, 0.7 + fl], [-16, -12, -2.3 + fl], [-16, 12, 2.3 - fl]].forEach(([fx, fy, a], i) => { c.save(); c.translate(fx, fy); c.rotate(a); c.beginPath(); c.ellipse(i < 2 ? 12 : 8, 0, i < 2 ? 14 : 9, 5, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); });
    c.beginPath(); c.ellipse(30, 0, 9, 7, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#8a6430'; c.beginPath(); c.ellipse(0, 0, 24, 17, 0, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(59,36,18,0.7)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-8, -15); c.lineTo(-8, 15); c.moveTo(8, -15); c.lineTo(8, 15); c.moveTo(-24, 0); c.lineTo(24, 0); c.stroke(); }
  else if (MARKER === 'bird') { c.translate(0, -30 + bob); c.scale(dir, 1); const fl = Math.sin(t * 9); c.strokeStyle = '#3b2412'; c.fillStyle = '#3b2412'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-30, -10 - fl * 14); c.quadraticCurveTo(-14, -18 - fl * 6, 0, 0); c.quadraticCurveTo(14, -18 - fl * 6, 30, -10 - fl * 14); c.stroke(); c.beginPath(); c.ellipse(2, 2, 10, 5, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(11, 1); c.lineTo(22, 4); c.stroke(); }
  else if (MARKER === 'bottle') { c.translate(0, -18 + bob); c.rotate(-0.5 + Math.sin(t * 2.4) * 0.25); c.fillStyle = 'rgba(120,150,110,0.85)'; c.strokeStyle = '#3b2412'; c.lineWidth = 2; rr(c, -24, -10, 36, 20, 8); c.fill(); c.stroke(); c.fillRect(12, -5, 12, 10); c.strokeRect(12, -5, 12, 10); c.fillStyle = '#8a5a2a'; c.fillRect(24, -5, 6, 10); c.fillStyle = '#f7ecd2'; c.fillRect(-16, -5, 22, 10); }
  else { c.translate(0, bob * 0.3); c.fillStyle = C.red; c.strokeStyle = '#3b2412'; c.lineWidth = 2; c.beginPath(); c.arc(0, -34, 14, Math.PI * 0.8, Math.PI * 2.2); c.lineTo(0, -6); c.closePath(); c.fill(); c.stroke(); c.fillStyle = C.cream; c.beginPath(); c.arc(0, -34, 5, 0, TAU); c.fill(); }
  c.restore();
}
// ---------------- captions: CONTENT.vo_words [[word, t0, t1, line]] -> chunks of up to ~4 words ----------------
const CAPS = (() => { const ws = CONTENT.vo_words || [], out = []; let cur = null;
  ws.forEach(([w, a, b, ln]) => { const len = cur ? cur.words.map((q) => q[0]).join(' ').length + 1 + w.length : 0;
    if (!cur || cur.line !== ln || cur.words.length >= 4 || len > 24 || /[.?!,;:]$/.test(cur.words[cur.words.length - 1][0])) { cur = { line: ln, words: [] }; out.push(cur); }
    cur.words.push([w, a, b]); });
  out.forEach((ch, i) => { ch.t0 = ch.words[0][1]; const nx = out[i + 1], end = ch.words[ch.words.length - 1][2]; ch.t1 = nx && nx.t0 - end < 0.6 ? nx.t0 : end + 0.35; });
  return out; })();
function captions(c, t) {
  const ch = CAPS.find((q) => t >= q.t0 && t < q.t1); if (!ch) return;
  const s = ch.words.map((q) => q[0].toUpperCase()).join(' '), f = SERIF(fit(c, s, SERIF, 50, 560, 30)), p = inn(t, ch.t0, 0.18);
  const sp = textW(c, ' ', f) * 1.5, ws = ch.words.map((q) => textW(c, q[0].toUpperCase(), f)), tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  let cur = -1; ch.words.forEach((q, i) => { if (t >= q[1]) cur = i; });
  let x = 337 - tot / 2; c.save(); c.globalAlpha = p; c.translate(337, Y.cap); c.scale(0.92 + 0.08 * p, 0.92 + 0.08 * p); c.translate(-337, -Y.cap);
  ch.words.forEach(([w], i) => { txt(c, w.toUpperCase(), x, Y.cap, { f, c: i === cur ? C.red : C.title, st: 'rgba(255,248,230,0.95)', sw: 8 }); x += ws[i] + sp; });
  c.restore();
}
const POSTER = () => !!window.__poster;
function explainer(c, t) {
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.filter = 'none';
  const poster = POSTER(); if (poster) t = TL.D;
  if (!MAPL) buildMap();
  c.fillStyle = '#c4bf9a'; c.fillRect(0, 0, W, H);
  const [sx, sy, si] = shipAt(t), cam = camAt(t);
  c.save(); c.translate(W / 2, Y.ship); c.scale(cam[2], cam[2]); c.translate(-cam[0], -cam[1]); c.drawImage(MAPL, 0, 0, MAPW, MAPH);
  const lw = 1 / Math.max(0.6, cam[2]);
  if (t > SEG[0][2]) { c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; for (const [col, wd, dy] of [['rgba(60,25,5,0.28)', 11, 4], ['rgba(255,244,214,0.92)', 10, 0]]) { c.strokeStyle = col; c.lineWidth = wd * lw; c.beginPath(); c.moveTo(SEG[0][0], SEG[0][1] + dy * lw); for (let i = 1; i <= si; i++) c.lineTo(SEG[i][0], SEG[i][1] + dy * lw); c.lineTo(sx, sy + dy * lw); c.stroke(); } c.restore(); c.save(); c.setLineDash([12 * lw, 9 * lw]); c.strokeStyle = C.red; c.lineWidth = 5 * lw; c.lineCap = 'round'; c.beginPath(); c.moveTo(SEG[0][0], SEG[0][1]); for (let i = 1; i <= si; i++) c.lineTo(SEG[i][0], SEG[i][1]); c.lineTo(sx, sy); c.stroke(); c.restore(); }
  c.save(); c.strokeStyle = C.red; c.lineWidth = 3 * lw; c.beginPath(); c.arc(SEG[0][0], SEG[0][1], 9 * lw, 0, TAU); c.stroke(); c.restore();
  c.restore();
  // marker + arrow drawn in screen space so they keep their size at every zoom
  { const [hx, hy] = toScreen(sx, sy, cam), a = SEG[si], b = SEG[si + 1] || a, ang = Math.atan2(b[1] - a[1], b[0] - a[0]), dir = b[0] < a[0] ? -1 : 1;
    if (t > SEG[0][2]) arrowHead(c, hx, hy, ang, 18, C.red); marker(c, hx, hy, t, ang, dir); }
  // stamps: dropped where the marker is at their time, then held fixed on screen
  if (!poster) STAMPS.forEach(([t0, a, b, o], i) => { const p = ez.back(span(t, t0, t0 + 0.35), 2.6), nx = STAMPS[i + 1], fade = Math.min(nx ? 1 - span(t, nx[0] - 0.05, nx[0] + 0.25) : 1, 1 - span(t, t0 + 3.5, t0 + 3.9), 1 - span(t, REVEAL[0], REVEAL[0] + 0.3)); if (p <= 0 || fade <= 0) return;
    const camT = camAt(t0), [px0, py0] = toScreen(...shipAt(t0).slice(0, 2), camT), w = Math.max(textW(c, a, TYPE(34)), textW(c, b, TYPE(27))) + 44;
    const x = clamp(px0, w / 2 + 30, 640 - w / 2), y = clamp(py0 + (o.below ? 120 : -140), Y.stampMin, Y.stampMax);
    c.save(); c.translate(x, y); c.rotate(i % 2 ? 0.05 : -0.05); c.scale(2 - p, 2 - p); c.globalAlpha = Math.min(1, p * 1.3) * fade; c.fillStyle = C.cream; c.fillRect(-w / 2, -52, w, 102); c.strokeStyle = C.red; c.lineWidth = 3; c.strokeRect(-w / 2 + 5, -47, w - 10, 92);
    txt(c, a, 0, -8, { f: TYPE(34), c: C.red, a: 'center' }); txt(c, b, 0, 32, { f: TYPE(27), c: C.title, a: 'center' }); c.restore(); });
  // compass rose (decorative, sits under the Reels UI)
  { const p = pop(t, 0.3, 0.5); if (p > 0) { c.save(); c.translate(610, 1150); c.scale(p, p); c.rotate((1 - p) * 2); c.fillStyle = C.ink; c.strokeStyle = C.ink; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU - Math.PI / 2, L2 = i % 2 ? 26 : 50; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - 0.2) * 10, Math.sin(a - 0.2) * 10); c.lineTo(Math.cos(a) * L2, Math.sin(a) * L2); c.lineTo(Math.cos(a + 0.2) * 10, Math.sin(a + 0.2) * 10); c.closePath(); i % 2 ? c.stroke() : c.fill(); } c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 38, 0, TAU); c.stroke(); txt(c, 'N', 0, -60, { f: SERIF(24), c: C.ink, a: 'center' }); c.restore(); } }
  // title band: the hook, fully on screen from the first frame
  c.fillStyle = lg(c, 0, 0, 0, Y.band, [[0, 'rgba(239,220,178,0.98)'], [0.78, 'rgba(239,220,178,0.9)'], [1, 'rgba(239,220,178,0)']]); c.fillRect(0, 0, W, Y.band);
  { const w1 = CONTENT.title1.split(' '), p1 = fit(c, CONTENT.title1, (p) => SERIF(p, 'italic'), 64, 632, 44), p2 = fit(c, CONTENT.title2, (p) => SERIF(p), 92, 632, 60);
    wordLine(c, w1.map((s, i) => [s, TL.title[0] + i * 0.05]), 44, Y.t1, SERIF(p1, 'italic'), C.title, t);
    wordLine(c, CONTENT.title2.split(' ').map((s, i) => [s, TL.title[1] + i * 0.05, C.red]), 44, Y.t2, SERIF(p2), C.title, t);
    txt(c, CONTENT.sub, 46, Y.sub, { f: TYPE(fit(c, CONTENT.sub, TYPE, 24, 630, 18)), c: '#6d3a1a' }); }
  // odometer: live distance along the route
  if (CONTENT.odo) { const O = CONTENT.odo, v = Math.round(O.to * (poster ? 1 : distAt(t))).toLocaleString('en-GB') + ' ' + (O.unit || 'km'), p = poster ? 1 : inn(t, T0, 0.4);
    if (p > 0) chip(c, v, 640, Y.odo, { f: TYPE(30), bg: C.cream, fg: C.red, stroke: C.red, sw: 2.5, a: 'right', r: 8, alpha: p }); }
  if (!poster && TL.count) { const K = CONTENT.counter, p = inn(t, TL.count[0], 0.4), o = 1 - span(t, TL.take[0] - 0.2, TL.take[0]); if (p > 0 && o > 0) { card(c, p * o); c.save(); c.globalAlpha = p * o;
    const n = Math.round(count(K.from, K.to, t, TL.count[0], TL.count[1])).toLocaleString('en-GB'), l2 = K.line2.replace('{n}', n), l2max = K.line2.replace('{n}', Math.max(K.from, K.to).toLocaleString('en-GB'));
    txt(c, K.line1, 339, Y.card + 64, { f: SERIF(fit(c, K.line1, SERIF, 48, 560, 34)), c: C.title, a: 'center' }); txt(c, l2, 339, Y.card + 132, { f: SERIF(fit(c, l2max, (q) => SERIF(q, 'italic'), 60, 560, 38), 'italic'), c: C.red, a: 'center' }); c.restore(); } }
  if (!poster) { const p = inn(t, TL.take[0] - 0.2, 0.4); if (p > 0) { card(c, p); const L1 = CONTENT.take.line1, L2 = CONTENT.take.line2;
    const f1 = fit(c, L1.join(' '), SERIF, 50, 560, 34), f2 = fit(c, L2.join(' '), (q) => SERIF(q, 'italic'), 54, 560, 34);
    wordLine(c, L1.map((s, i) => [s, TL.take[0] + i * 0.1]), 339, Y.card + 66, SERIF(f1), C.title, t, { a: 'center' });
    wordLine(c, L2.map((s, i) => [s, TL.take[1] + i * 0.12, i === L2.length - 1 ? C.red : undefined]), 339, Y.card + 134, SERIF(f2, 'italic'), C.title, t, { a: 'center' }); } }
  if (!poster && t < TL.take[0] - 0.2) captions(c, t);   // the takeaway card is its own caption
  // follow prompt in the last moments (optional)
  if (!poster && CONTENT.cta) { const p = inn(t, TL.D - 1.2, 0.3); if (p > 0) chip(c, CONTENT.cta, 339, Y.cap - 40, { f: TYPE(26), bg: C.red, fg: '#fff8e6', a: 'center', r: 10, alpha: p }); }
  c.fillStyle = rg(c, W / 2, H / 2, H * 0.32, H * 0.72, [[0, 'rgba(70,35,5,0)'], [1, 'rgba(70,35,5,0.6)']]); c.fillRect(0, 0, W, H); grain(c, t, 0.06, 'multiply');
}

// =================================== SOUND SCORE ===================================
function scoreSound(k) {
  k = gainKit(k, 2.0);
  padBed(k, 0, TL.D, { bpm: 66, chords: [['D3', 'A3', 'F4'], ['Bb2', 'F3', 'D4'], ['C3', 'G3', 'E4'], ['A2', 'E3', 'C#4']], cut: 800, gain: 0.75 });
  for (let t = 0; t < TL.D; t += 3) k.hiss(t, { color: 'brown', dur: 3.2, filter: 'lowpass', ff: [[0, 250], [1.6, 700], [3.2, 250]], gain: 0.22, a: 1.4, hold: 0.2, bus: 'amb' });
  SND.tick1(k, 0.02, 0, 0.8);
  SND.scratch(k, ROUTE[0][2], ROUTE[ROUTE.length - 1][2] - ROUTE[0][2], 0, 0.55);
  STAMPS.forEach(([t0, , , o], i) => { k.play('stamp', t0 + 0.2, { gain: 0.35 }); k.voice(t0 + 0.25, { f: ['A5', 'E5', 'D5', 'A5', 'F5', 'E5'][i % 6], dur: 1.2, gain: 0.05, a: 0.003, verb: 0.5 });
    if (o.sad) k.voice(t0, { f: [[0, 110], [1.5, 82]], dur: 1.8, gain: 0.1, a: 0.3, filter: 'lowpass', ff: 500 }); });
  SND.swipe(k, REVEAL[0], 0, 0.6);
  if (TL.count) { const K = CONTENT.counter, step = Math.max(1, Math.abs(K.from - K.to) / 14); let last = null; for (let t = TL.count[0]; t <= TL.count[1]; t += 1 / 60) { const v = Math.round(count(K.from, K.to, t, TL.count[0], TL.count[1]) / step); if (v !== last) { k.play('tick', t, { f: 2000 + (v % 20) * 40, gain: 0.2, soft: true }); last = v; } } }
  SND.chord(k, TL.take[1] + 0.2, ['D4', 'F#4', 'A4', 'D5'], 1);
}
