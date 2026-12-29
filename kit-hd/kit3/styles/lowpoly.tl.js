// Low-Poly Atlas timeline (story seconds), built from the content. Pure: runs in the page and in Node.
function makeTL(C) {
  const T = { title: [0.3, 0.55], date: 1.3, first: 1.9, roads: [], march: [] };
  let cursor = 2.4, prevStart = 2.4, floor = 0;
  C.routes.forEach((r, i) => {
    const branch = i > 0 && r.branch, start = branch ? Math.max(prevStart + 0.5, floor) : cursor, dur = r.dur || (branch ? 1.6 : 2.0), end = start + dur;
    T.roads.push([start, end]); prevStart = start; cursor = Math.max(cursor, end + 0.3);
    if (r.march) { T.march[i] = [end, end + 2.6]; cursor = end + 2.8; floor = cursor; }
  });
  T.count = C.counter ? [cursor + 0.2, cursor + 2.2] : null;
  const tk = T.count ? T.count[1] + 1.0 : cursor + 0.6;
  T.take = C.take ? [tk, tk + 0.5] : null;
  T.D = (T.take ? T.take[1] : tk) + 2.6;
  T.poster = Math.max(...T.roads.map((r) => r[1])) + 0.05;
  T.capHide = [];
  if (T.count) T.capHide.push([T.count[0] - 0.2, T.count[1] + 0.9]);
  if (T.take) T.capHide.push([T.take[0] - 0.2, T.D + 99]);
  T.anchors = { title: 0 };
  T.roads.forEach((r, i) => { T.anchors['route' + i] = r[0]; if (T.march[i]) T.anchors['march' + i] = T.march[i][0]; });
  if (T.count) T.anchors.count = T.count[0] - 0.2;
  if (T.take) T.anchors.take = T.take[0];
  return T;
}
if (typeof module !== 'undefined') module.exports = { makeTL };
