// Exploded View timeline (story seconds), built from the content. Pure: runs in the page and in Node.
function makeTL(C) {
  const n = C.parts.length, gap = n > 6 ? 0.42 : 0.5, T = { title: [0.25, 0.45, 0.65], sep: 1.9, gap };
  T.sepAt = Array.from({ length: n }, (_, i) => T.sep + i * gap);
  const lastSep = T.sepAt[n - 1] + 0.6;
  T.hi = C.hi ? [lastSep + 0.5, lastSep + 3.7] : null;
  const after = T.hi ? T.hi[1] + 0.5 : lastSep + 1.2;
  T.collapse = [after, after + 0.9];
  T.take = C.take ? [T.collapse[1] + 0.3, T.collapse[1] + 0.8] : null;
  T.D = (T.take ? T.take[1] : T.collapse[1]) + 2.6;
  T.poster = T.hi ? T.hi[0] - 0.2 : lastSep;
  T.capHide = [];
  if (T.hi) T.capHide.push([T.hi[0] + 0.25, T.hi[1] + 0.2]);
  if (T.take) T.capHide.push([T.take[0] - 0.1, T.D + 99]);
  T.anchors = { title: 0 };
  for (let i = 0; i < n; i++) T.anchors['part' + i] = T.sepAt[i];
  if (T.hi) T.anchors.hi = T.hi[0];
  T.anchors.collapse = T.collapse[0];
  if (T.take) T.anchors.take = T.take[0];
  return T;
}
if (typeof module !== 'undefined') module.exports = { makeTL };
