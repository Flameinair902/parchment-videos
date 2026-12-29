// Data Story timeline (story seconds), built from the content. Pure: runs in the page and in Node.
function makeTL(C) {
  const T = { hook: { tag: 0.1, count: [0.3, 2.4], sub: 2.6 }, cuts: [], scenes: [], anchors: { title: 0 } };
  let cut;
  if (C.line) {
    T.hook.shrink = [3.6, 4.3];
    T.line = { title: 3.9, axes: [3.9, 4.5], draw: [4.5, 7.9], span: C.line.span ? [8.1, 8.9] : null, note: C.line.note ? 8.5 : null };
    T.scenes.push('line'); T.anchors.line = 3.9; if (T.line.span) T.anchors.span = 8.1;
    cut = 10.0;
  } else { T.scenes.push('hook'); cut = 3.9; }
  if (C.hook && C.hook.sub) T.anchors.sub = T.hook.sub;
  const next = (type) => { T.cuts.push({ t: cut, d: 0.55, type, dir: 1 }); return cut + 0.55; };
  if (C.bars) {
    const s = next('up'), n = C.bars.items.length, gap = n > 6 ? 0.22 : 0.26;
    T.bars = { title: s, base: [s + 0.05, s + 0.45], bar0: s + 0.45, gap };
    T.bars.ring = T.bars.bar0 + n * gap + 0.6; T.bars.ringNote = T.bars.ring + 0.4;
    T.scenes.push('bars'); T.anchors.bars = s; if (C.bars.key != null) T.anchors.ring = T.bars.ring;
    cut = T.bars.ringNote + 1.4;
  }
  if (C.cmp) {
    const s = next('push'); T.cmp = { a: s, b: s + 0.4, x: [s + 0.95, s + 1.75], sub: s + 1.85 };
    T.scenes.push('cmp'); T.anchors.cmp = s; T.anchors.mult = T.cmp.x[0];
    cut = T.cmp.sub + 1.4;
  }
  const s = next('up'), n1 = String(C.take.line1).split(/\s+/).length, n2 = String(C.take.line2).split(/\s+/).length;
  T.take = { w1: Array.from({ length: n1 }, (_, i) => s + i * 0.15) };
  const s2 = s + n1 * 0.15 + 0.2; T.take.w2 = Array.from({ length: n2 }, (_, i) => s2 + i * 0.15);
  T.take.pill = s2 + n2 * 0.15 + 0.25; T.take.note = T.take.pill + 0.45;
  T.scenes.push('take'); T.anchors.take = s;
  T.D = T.take.note + 2.2;
  T.poster = T.line ? T.line.draw[1] + 1.0 : 2.5;
  T.capHide = [[s - 0.1, T.D + 99]];
  return T;
}
if (typeof module !== 'undefined') module.exports = { makeTL };
