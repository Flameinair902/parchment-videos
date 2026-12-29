// =====================================================================================================
// STYLE: Low-Poly Atlas (content-driven, kit v3)
// Flat-shaded sunset terrain with routes that draw themselves and a campaign arrow that follows them.
// World: x is east (right), z is south (towards the viewer); keep places within -9..9.
// =====================================================================================================
const C = { sky: '#f2b07a', ink: '#2a1a10', red: '#c4302b', road: '#fff3d6', cream: '#fff4e6' };
const HEAD = (px, it = '') => `${it} 900 ${px}px "Playfair Display", Georgia, serif`, MONO = (px, w = 700) => `${w} ${px}px "JetBrains Mono", ui-monospace, monospace`;
const TL = makeTL(CONTENT);
const CAP = { y: 965, font: HEAD(46), fg: C.cream, hi: '#ffd27a', stroke: 'rgba(42,26,16,0.9)', sw: 10, upper: false };
const words = (s) => String(s || '').split(/\s+/).filter(Boolean);
const LAND = Object.assign({ preset: 'hills', blobs: [], noise: 1 }, CONTENT.land || {});
const hgt = (x, z) => {
  let h = LAND.preset === 'sea' ? -0.9 + 0.3 * LAND.noise * (Math.sin(x * 1.1 + z * 0.7) + Math.cos(z * 1.3 - x * 0.4))
    : 1.3 * Math.sin(x * 0.45) * Math.cos(z * 0.38) + 0.7 * Math.sin(x * 1.1 + z * 0.7) + 0.45 * Math.cos(z * 1.3 - x * 0.4) + Math.max(0, -z - 3) * 0.4 + 0.45;
  for (const [bx, bz, r, bh] of LAND.blobs) { const d2 = ((x - bx) ** 2 + (z - bz) ** 2) / (r * r); h += bh * Math.exp(-d2) * (bh > 0 ? 1 + 0.18 * LAND.noise * Math.sin(x * 2.3 + z * 1.7) : 1); }
  return h;
};
const PLACES = {}; (CONTENT.places || []).forEach((p) => { PLACES[p.id || p.name] = p; });
const ptOf = (q) => (typeof q === 'string' ? [PLACES[q].x, PLACES[q].z] : q);
const ROUTES = CONTENT.routes.map((r) => r.pts.map(ptOf));
// each place pops when the first route touching it starts
const placeT = (() => { const o = {}; CONTENT.routes.forEach((r, i) => r.pts.forEach((q, j) => { if (typeof q === 'string' && o[q] == null) o[q] = i === 0 && j === 0 ? TL.first : TL.roads[i][0] + (j === 0 ? 0 : (TL.roads[i][1] - TL.roads[i][0]) * j / (r.pts.length - 1)); })); (CONTENT.places || []).forEach((p) => { const k = p.id || p.name; if (o[k] == null) o[k] = TL.first; }); return o; })();
const counterAt = (t) => { const k = CONTENT.counter, step = k.step || Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, k.to))) - 2)); return Math.round(lerp(k.from || 0, k.to, ez.out3(span(t, TL.count[0], TL.count[1]))) / step) * step; };
let G = null;
function V(x, z) { return new THREE.Vector3(x, Math.max(hgt(x, z), 0.12) + 0.08, z); }
const WATER_Y = 0.05;
// value noise for surface detail and colour variation
const VN = (() => { const R = rng('vn'), T = Float32Array.from({ length: 256 * 256 }, () => R()); return (x, z) => { const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), g = (a, b) => T[((b & 255) << 8) | (a & 255)]; return lerp(lerp(g(xi, zi), g(xi + 1, zi), u), lerp(g(xi, zi + 1), g(xi + 1, zi + 1), u), v); }; })();
const fbm2 = (x, z) => VN(x, z) * 0.55 + VN(x * 2.3, z * 2.3) * 0.3 + VN(x * 5.1, z * 5.1) * 0.15;
const terrainY = (x, z) => { const h = hgt(x, z); return h + (h > 0.12 ? (fbm2(x * 1.9, z * 1.9) - 0.5) * 0.34 * clamp((h - 0.12) * 1.4) : 0); };
function buildLand() {
  let g = new THREE.PlaneGeometry(40, 40, 260, 260); g.rotateX(-Math.PI / 2); g = g.toNonIndexed();
  const p = g.attributes.position, cols = new Float32Array(p.count * 3), col = new THREE.Color(), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) p.setY(i, terrainY(p.getX(i), p.getZ(i)));
  const C3 = (h) => new THREE.Color(h), sand = C3('#f0d49a'), wet = C3('#b99a68'), bed = C3('#2f6f7a'), grassA = C3('#8fbf45'), grassB = C3('#5f9a35'), dry = C3('#c3b257'), forest = C3('#2f6b34'), rock = C3('#77746a'), rockB = C3('#55524c'), snow = C3('#fbf7f2');
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3, ys = [p.getY(i), p.getY(i + 1), p.getY(i + 2)], y = (ys[0] + ys[1] + ys[2]) / 3, slope = (Math.max(...ys) - Math.min(...ys)) / 0.154;
    const n = fbm2(x * 0.8 + 7, z * 0.8 + 3), n2 = VN(x * 6.7, z * 6.7);
    if (y < -0.02) col.copy(bed).lerp(wet, clamp(1 + y * 2.5)); else if (y < 0.17) col.copy(sand).lerp(wet, clamp((0.09 - y) * 9)); else {
      col.copy(grassA).lerp(grassB, clamp((n - 0.35) * 3)).lerp(dry, clamp((0.42 - n) * 4)); col.lerp(forest, clamp((y - 0.8) * 1.3));
      col.lerp(tmp.copy(rock).lerp(rockB, n2), clamp((slope - 0.75) * 1.6) * 0.85 + clamp((y - 1.75) * 1.6)); col.lerp(snow, clamp((y - 2.45 + (n2 - 0.5) * 0.5) * 3.5)); }
    col.multiplyScalar(0.9 + n2 * 0.2); for (let k = 0; k < 3; k++) col.toArray(cols, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.96 })); m.receiveShadow = m.castShadow = true; return m;
}
// forests: thousands of small trees, denser in patches, kept off roads and towns
function buildTrees(keepOut) {
  const pos = [], R = rng('trees');
  for (let k = 0; k < 26000 && pos.length < 4200; k++) { const x = -15 + R() * 30, z = -16 + R() * 29, y = terrainY(x, z); if (y < 0.28 || y > 1.75 || fbm2(x * 0.75 + 31, z * 0.75 + 11) < 0.55 || keepOut.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r)) continue; pos.push([x, y, z, 0.6 + R() * 0.8, R()]); }
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(0.075, 0.24, 6), new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 1 }), pos.length), o = new THREE.Object3D(), c = new THREE.Color();
  pos.forEach(([x, y, z, s, h], i) => { o.position.set(x, y + 0.1 * s, z); o.scale.setScalar(s); o.rotation.y = h * 6; o.updateMatrix(); crown.setMatrixAt(i, o.matrix); crown.setColorAt(i, c.set(h < 0.5 ? '#2c6a37' : h < 0.85 ? '#43833a' : '#7a9b38')); });
  crown.castShadow = crown.receiveShadow = true; return crown;
}
// sea with depth colour, moving ripples, surf at the shore and sun glint
function buildWater(sunDir) {
  const N = 512, S = 40, data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = terrainY((i / (N - 1) - 0.5) * S, (j / (N - 1) - 0.5) * S), v = clamp((WATER_Y - h) / 1.2) * 255, k = (j * N + i) * 4; data[k] = data[k + 1] = data[k + 2] = v; data[k + 3] = 255; }
  const depth = new THREE.DataTexture(data, N, N, THREE.RGBAFormat); depth.magFilter = depth.minFilter = THREE.LinearFilter; depth.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 }, depth: { value: depth }, sun: { value: sunDir.clone().normalize() }, fogColor: { value: new THREE.Color(C.sky) } },
    vertexShader: 'varying vec3 w; void main(){vec4 p=modelMatrix*vec4(position,1.0);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform float t;uniform sampler2D depth;uniform vec3 sun,fogColor;varying vec3 w;
      void main(){vec2 uv=w.xz/40.0+0.5;float inside=step(0.0,uv.x)*step(uv.x,1.0)*step(0.0,uv.y)*step(uv.y,1.0);float d=mix(1.0,texture2D(depth,uv).r,inside);
        vec2 p=w.xz;float gx=0.0,gz=0.0;for(int i=0;i<5;i++){float f=float(i);vec2 k=vec2(cos(f*2.3+0.4),sin(f*2.3+0.4))*(2.2+f*1.9);float ph=dot(k,p)+t*(1.1+f*0.45)+sin(p.x*0.7+f)*1.5;float a=0.05/(1.0+f*0.6);gx+=k.x*cos(ph)*a*0.3;gz+=k.y*cos(ph)*a*0.3;}
        vec3 n=normalize(vec3(-gx,1.0,-gz));vec3 v=normalize(cameraPosition-w);
        vec3 c=mix(vec3(0.33,0.78,0.74),vec3(0.09,0.42,0.60),smoothstep(0.02,0.3,d));c=mix(c,vec3(0.035,0.20,0.40),smoothstep(0.3,0.95,d));
        float fr=pow(1.0-max(dot(n,v),0.0),3.0);c=mix(c,vec3(0.98,0.74,0.55),fr*0.65);c*=0.92+0.16*n.x*3.0;
        float sp=pow(max(dot(reflect(-sun,n),v),0.0),90.0);c+=vec3(1.0,0.85,0.55)*sp*1.3;
        float surf=smoothstep(0.075,0.0,d)*(0.55+0.45*sin(d*190.0-t*2.6+sin(p.x*5.0)+sin(p.y*4.0)));float line=smoothstep(0.022,0.004,d);c=mix(c,vec3(1.0,0.97,0.9),clamp(max(surf*0.8,line),0.0,1.0)*inside);
        float fog=smoothstep(27.0,52.0,length(cameraPosition-w));gl_FragColor=vec4(mix(c,fogColor,fog),0.96);}` });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), mat); m.rotation.x = -Math.PI / 2; m.position.y = WATER_Y; return m;
}
function buildClouds() {
  const g = new THREE.Group(), R = rng('clouds'), mat = new THREE.MeshStandardMaterial({ color: '#fff6ec', flatShading: true, roughness: 1, transparent: true, opacity: 0.88, emissive: '#5a3a2a', emissiveIntensity: 0.25 });
  [[-7.5, -7], [7.8, -3], [-8.5, 3.5], [8.8, 6], [2.5, -10.5]].forEach(([x, z], i) => { const c = new THREE.Group(); for (let k = 0; k < 7; k++) { const s = 0.28 + R() * 0.36, m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), mat); m.position.set((k - 3) * 0.33 + (R() - 0.5) * 0.3, R() * 0.22, (R() - 0.5) * 0.7); m.scale.y = 0.62; m.castShadow = true; c.add(m); } c.position.set(x, 4.2 + (i % 3) * 0.35, z); c.userData.x = x; g.add(c); });
  return g;
}
function init3() {
  const r = makeGL(); if (!r) return null;
  const s = new THREE.Scene(); s.background = new THREE.Color(C.sky); s.fog = new THREE.Fog(C.sky, 27, 54);
  const camera = new THREE.PerspectiveCamera(34, W / H, 0.1, 200);
  const sunDir = new THREE.Vector3(-7, 5.5, 3);
  s.add(new THREE.HemisphereLight('#bcd4ff', '#5a3f2c', 0.62));
  const sun = new THREE.DirectionalLight('#ffd2a0', 1.25); sun.position.copy(sunDir).multiplyScalar(2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.radius = 3; Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 }); s.add(sun);
  s.add(buildLand());
  const water = buildWater(sunDir); s.add(water);
  const keep = []; (CONTENT.places || []).forEach((p) => keep.push([p.x, p.z, 0.75]));
  ROUTES.forEach((pts) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(90).forEach((q) => keep.push([q.x, q.z, 0.3])));
  s.add(buildTrees(keep));
  const clouds = buildClouds(); s.add(clouds);
  const roads = ROUTES.map((pts, i) => { const flat = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z))), dense = flat.getSpacedPoints(120).map((q) => V(q.x, q.z)), curve = new THREE.CatmullRomCurve3(dense), geo = new THREE.TubeGeometry(curve, 240, 0.1, 6); const m = M3(geo, CONTENT.routes[i].color || C.road, { roughness: 0.6, emissive: CONTENT.routes[i].color || '#ffb84a', emissiveIntensity: 0.55 }); s.add(m);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 12), new THREE.MeshBasicMaterial({ color: '#fff7df' })); s.add(head); return { curve, m, head, n: geo.index.count }; });
  (CONTENT.places || []).forEach((pl, pi) => { if (pl.city === false) return; const big = pi === 0 || pl.city === 'big', city = new THREE.Group(); city.position.set(pl.x, Math.max(hgt(pl.x, pl.z), 0.1), pl.z); s.add(city); city.userData.key = pl.id || pl.name;
    const cr = rng('city' + pi); for (let i = 0; i < (big ? 14 : 6); i++) { const a = cr() * TAU, d = cr() * (big ? 0.55 : 0.3), h = 0.12 + cr() * 0.22; put(city, M3(new THREE.BoxGeometry(0.16, h, 0.16), '#f4ece0'), Math.cos(a) * d, h / 2, Math.sin(a) * d); put(city, M3(new THREE.ConeGeometry(0.14, 0.1, 4), '#c8553d'), Math.cos(a) * d, h + 0.05, Math.sin(a) * d).rotation.y = Math.PI / 4; } });
  const sh = new THREE.Shape(); sh.moveTo(-0.9, -0.2); sh.lineTo(0.4, -0.2); sh.lineTo(0.4, -0.45); sh.lineTo(1.0, 0); sh.lineTo(0.4, 0.45); sh.lineTo(0.4, 0.2); sh.lineTo(-0.9, 0.2); sh.closePath();
  const arrow = new THREE.Group(); const am = M3(new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false }), C.red, { roughness: 0.55 }); am.rotation.x = -Math.PI / 2; arrow.add(am); s.add(arrow);
  return { r, s, camera, roads, arrow, water, clouds };
}
const marchNow = (t) => { for (let i = 0; i < TL.march.length; i++) { const m = TL.march[i]; if (m && t > m[0] - 0.2 && t < m[1] + 0.6) return i; } return -1; };
function pose(t) {
  G.roads.forEach((rd, i) => { const p = ez.inout3(span(t, TL.roads[i][0], TL.roads[i][1])); rd.m.geometry.setDrawRange(0, Math.floor(rd.n * p / 36) * 36); rd.m.visible = p > 0; rd.head.visible = p > 0 && p < 1; if (rd.head.visible) rd.head.position.copy(rd.curve.getPointAt(p)); });
  G.water.material.uniforms.t.value = t; G.clouds.children.forEach((c, i) => { c.position.x = c.userData.x + t * (0.07 + (i % 3) * 0.02); });
  const mi = marchNow(t); G.arrow.visible = mi >= 0;
  if (mi >= 0) { const M = TL.march[mi], u = ez.inout3(span(t, M[0], M[1])), cv = G.roads[mi].curve, pt = cv.getPointAt(clamp(u * 0.92 + 0.04)), tg = cv.getTangentAt(clamp(u * 0.92 + 0.04));
    G.arrow.position.set(pt.x, pt.y + 0.35 + Math.abs(Math.sin(t * 9)) * 0.05, pt.z); G.arrow.rotation.y = -Math.atan2(tg.z, tg.x); G.arrow.scale.setScalar(Math.max(0.001, pop(t, M[0] - 0.2, 0.4) * (1 - span(t, M[1] + 0.2, M[1] + 0.6)))); }
  const k = span(t, TL.D * 0.45, TL.D * 0.75), a = lerp(-0.22, 0.25, t / TL.D), R = lerp(22, 24.5, k); G.camera.position.set(Math.sin(a) * R, lerp(18, 20, k), Math.cos(a) * R + 2); G.camera.lookAt(0, 0, lerp(-2.2, -3.0, k));
}
function overlay(c, t) {
  const P = !!window.__poster, tt = P ? 99 : t;
  c.fillStyle = lg(c, 0, 0, 0, 430, [[0, 'rgba(250,215,170,0.96)'], [0.72, 'rgba(250,215,170,0.62)'], [1, 'rgba(250,215,170,0)']]); c.fillRect(0, 0, W, 430);
  { const p = P ? 1 : inn(t, TL.date, 0.5); if (p > 0 && CONTENT.date) txt(c, String(CONTENT.date).toUpperCase(), 50, 196, { f: MONO(24), c: '#8a3b1d', ls: 3, alpha: p }); }
  const w1 = words(CONTENT.title1), w2 = words(CONTENT.title2), F1 = textW(c, CONTENT.title1 || '', HEAD(80)) > 620 ? 66 : 80, F2 = textW(c, CONTENT.title2 || '', HEAD(80, 'italic')) > 620 ? 66 : 80;
  wordLine(c, w1.map((w, i) => [w, TL.title[0] + i * 0.12]), 46, 282, HEAD(F1), C.ink, tt);
  wordLine(c, w2.map((w, i) => [w, TL.title[1] + i * 0.12]), 46, 370, HEAD(F2, 'italic'), C.ink, tt);
  if (G) { (CONTENT.places || []).forEach((pl, pi) => { if (pl.label === false) return; const [rx, ry] = proj3(G.camera, V(pl.x, pl.z).add(new THREE.Vector3(0, 0.5, 0))), p = P ? 1 : pop(t, placeT[pl.id || pl.name], 0.4); if (p <= 0 || ry < 420) return;
      c.save(); c.translate(rx, ry - 30); c.scale(p, p); chip(c, String(pl.name).toUpperCase(), 0, -26, { f: MONO(pi === 0 ? 24 : 22), bg: C.ink, fg: '#fff', a: 'center', ls: 2 }); c.fillStyle = C.ink; c.beginPath(); c.moveTo(-9, 20); c.lineTo(9, 20); c.lineTo(0, 34); c.fill(); c.restore(); });
    if (!P) CONTENT.routes.forEach((r, i) => { if (!r.chip) return; let a, x, y;
      if (TL.march[i]) { const M = TL.march[i]; if (t < M[0] || t > M[1] + 0.6) return; [x, y] = proj3(G.camera, G.arrow.position); a = inn(t, M[0], 0.4) * (1 - span(t, M[1] + 0.1, M[1] + 0.5)); y = Math.max(460, y - 110); }
      else { const t0 = TL.roads[i][1] - 0.2; a = inn(t, t0, 0.4) * (1 - span(t, t0 + 2.4, t0 + 2.8)); if (a <= 0) return; const e = ROUTES[i][ROUTES[i].length - 1]; [x, y] = proj3(G.camera, V(e[0], e[1])); y = Math.max(460, y + 40); }
      if (a > 0) chip(c, String(r.chip).toUpperCase(), clamp(x, 210, 510), y, { f: MONO(22), bg: C.red, fg: '#fff', a: 'center', alpha: a }); }); }
  if (TL.count && !P) { const p = inn(t, TL.count[0] - 0.2, 0.4), o = 1 - span(t, (TL.take ? TL.take[0] : 1e9) - 0.4, TL.take ? TL.take[0] : 1e9); if (p > 0 && o > 0) { const k = CONTENT.counter; c.save(); c.globalAlpha = p * o; rr(c, 40, 790, 640, 190, 28); c.fillStyle = 'rgba(255,244,230,0.94)'; c.fill();
    txt(c, (k.prefix || '') + counterAt(t).toLocaleString('en-US') + (k.unit ? ' ' + k.unit : ''), 360, 892, { f: HEAD(84), c: C.ink, a: 'center' }); txt(c, String(k.line || '').toUpperCase(), 360, 942, { f: MONO(22), c: '#8a3b1d', a: 'center', ls: 2 }); c.restore(); } }
  if (TL.take && !P) { const p = inn(t, TL.take[0] - 0.2, 0.4); if (p > 0) { c.save(); c.globalAlpha = p; rr(c, 40, 770, 640, 230, 28); c.fillStyle = 'rgba(255,244,230,0.94)'; c.fill(); c.restore();
    const a = words(CONTENT.take.line1), b = words(CONTENT.take.line2), F = Math.max(textW(c, CONTENT.take.line1, HEAD(60)), textW(c, CONTENT.take.line2, HEAD(60, 'italic'))) > 580 ? 50 : 60;
    wordLine(c, a.map((w, i) => [w, TL.take[0] + i * 0.1]), 360, 866, HEAD(F), C.ink, t, { a: 'center' });
    wordLine(c, b.map((w, i) => [w, TL.take[1] + i * 0.1, i === b.length - 1 ? C.red : null]), 360, 950, HEAD(F, 'italic'), C.ink, t, { a: 'center' }); } }
}
function styleFrame(ctx, t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
  if (!G) G = init3();
  if (G) { pose(t); G.r.render(G.s, G.camera); ctx.drawImage(G.r.domElement, 0, 0); } else fillAll(ctx, C.sky);
  bloom(ctx, 0.22, 0.8); overlay(ctx, t); grain(ctx, t, 0.03); vignette(ctx, 0.3);
}
// ---------- sound: slow low drums, warm pad, horn chords, quill scratch per route, marching steps, ticks ----------
function styleBed(k, D) {
  padBed(k, 0, D, { bpm: 80, chords: [['D3', 'F3', 'A3'], ['Bb2', 'D3', 'F3'], ['C3', 'E3', 'G3'], ['A2', 'C#3', 'E3']], cut: 900, gain: 0.8 });
  const beat = 60 / 80; for (let t = 2.4; t < D - 1; t += beat) { const acc = Math.round((t - 2.4) / beat) % 4 === 0; k.voice(t, { f: [[0, acc ? 95 : 80], [0.18, 42]], dur: 0.35, gain: acc ? 0.4 : 0.25 }); k.hiss(t, { color: 'brown', dur: 0.12, filter: 'lowpass', ff: 700, gain: 0.12 }); }
}
function styleScore(k) {
  const horn = (t, notes, g = 1) => notes.forEach((n, i) => k.voice(t, { type: 'sawtooth', f: n, dur: 1.8, gain: 0.035 * g, a: 0.15, hold: 1, filter: 'lowpass', ff: [[0, 600], [0.4, 1500], [1.8, 700]], verb: 0.4, pan: (i - 1) * 0.3 }));
  horn(TL.title[0], ['D3', 'A3', 'D4']); if (CONTENT.date) SND.tick1(k, TL.date, -0.3);
  Object.values(placeT).sort((a, b) => a - b).forEach((t, i) => k.play('pop', t, { f: 600 + i * 40, gain: 0.4 }));
  TL.roads.forEach(([a, b], i) => SND.scratch(k, a, b - a, (i % 2 ? 0.3 : -0.3), 0.8));
  TL.march.forEach((M) => { if (!M) return; for (let t = M[0]; t < M[1]; t += 0.25) k.hiss(t, { color: 'brown', dur: 0.06, filter: 'lowpass', ff: 600, gain: 0.12, soft: true }); });
  if (TL.count) { let last = -1; const k0 = CONTENT.counter; for (let t = TL.count[0]; t <= TL.count[1]; t += 1 / 60) { const v = Math.floor(16 * (counterAt(t) - (k0.from || 0)) / Math.max(1e-9, k0.to - (k0.from || 0))); if (v !== last && v > 0) { k.play('tick', t, { f: 2400 + v * 90, gain: 0.3, soft: true }); last = v; } } k.play('pop', TL.count[1], { f: 700, gain: 0.5 }); }
  if (TL.take) horn(TL.take[1] + 0.2, ['D3', 'F#3', 'A3', 'D4'], 1.2);
}
