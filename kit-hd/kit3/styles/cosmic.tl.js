// Cosmic Scale timeline (story seconds), built from the content. Pure: runs in the page and in Node.
function makeTL(C) {
  const n = C.bodies.length, T = { title: [0.3, 0.5, 0.7], titleOut: 2.7, labs: [2.6], beats: [0], pulls: [] };
  let b = 4.3;
  for (let i = 1; i < n; i++) {
    const last = i === n - 1; if (last && i > 1) b += 0.6;            // a breath of near-silence before the big reveal
    T.beats.push(b); T.pulls.push([b - 1.5, b]); T.labs.push(last ? b + 0.3 : b - 0.1);
    if (!last) b += 2.2;
  }
  const bl = T.beats[n - 1];
  T.reveal = n > 1 ? bl - 1.5 : 1.0;                                    // riser starts, glow builds, boom at bl - 0.3
  T.count = C.counter ? [bl + 1.6, bl + 3.2] : null;
  T.take = C.take ? (T.count ? T.count[1] + 1.0 : bl + 2.0) : null;
  T.D = (T.take || (T.count ? T.count[1] : bl)) + 2.6;
  T.poster = Math.max(bl + 0.6, (T.take || T.D) - 0.3);
  T.capHide = T.take ? [[T.take - 0.1, T.D + 99]] : [];
  T.anchors = { title: 0 };
  for (let i = 1; i < n; i++) T.anchors['body' + i] = T.pulls[i - 1][0] + 0.3;
  if (T.count) T.anchors.count = T.count[0] - 0.2;
  if (T.take) T.anchors.take = T.take;
  return T;
}
if (typeof module !== 'undefined') module.exports = { makeTL };
