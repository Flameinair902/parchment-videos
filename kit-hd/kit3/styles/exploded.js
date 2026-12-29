// =====================================================================================================
// STYLE: Exploded View (content-driven, kit v3)
// A clean studio teardown: the object turns, lifts apart into labelled layers, one glows, then it snaps back.
// =====================================================================================================
const C = { bg: '#10141d', ink: '#f4f6fb', blue: '#6ea8ff', line: '#aab6cc' };
const HEAD = (px) => `700 ${px}px "Space Grotesk", system-ui, sans-serif`, MONO = (px, w = 700) => `${w} ${px}px "JetBrains Mono", ui-monospace, monospace`;
const TL = makeTL(CONTENT);
const CAP = { y: 900, font: HEAD(44), fg: C.ink, hi: C.blue, stroke: 'rgba(8,10,16,0.9)', sw: 10 };
const words = (s) => String(s || '').split(/\s+/).filter(Boolean);
const OBJ = Object.assign({ w: 2.2, d: 4.4, shape: 'box' }, CONTENT.object || {});
const KS = 4.4 / Math.max(OBJ.w, OBJ.d);                      // world units per content unit
const PARTS = CONTENT.parts.map((p) => Object.assign({ mat: 'matte', color: '#9aa1ad' }, p));
const NP = PARTS.length;
// closed stack from the bottom up (part 0 is on top)
const CLOSED = (() => { const y = new Array(NP); let acc = 0; for (let i = NP - 1; i >= 0; i--) { y[i] = acc; acc += (PARTS[i].h + Math.max(0, ...(PARTS[i].details || []).map((q) => q.h || 0.1))) * KS + 0.03; } return { y, H: acc }; })();
const avgH = CLOSED.H / NP, GAPU = 0.78 + avgH * 0.8, H_OPEN = CLOSED.H + (NP - 1) * GAPU;
const sepP = (t, i) => ez.out3(span(t, TL.sepAt[i], TL.sepAt[i] + 0.55)) * (1 - ez.inout3(span(t, TL.collapse[0] + (NP - 1 - i) * 0.08, TL.collapse[1])));
const layerY = (t, i) => CLOSED.y[i] + (NP - 1 - i) * GAPU * sepP(t, i);
const MATS = { glass: { transparent: true, opacity: 0.34, roughness: 0.03, metalness: 0.0, clearcoat: 1 }, screen: { roughness: 0.12, clearcoat: 1, emissive: '#10205c', emissiveIntensity: 0.8 }, metal: { metalness: 1.0, roughness: 0.26 }, plastic: { roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.25 }, matte: { roughness: 0.78 }, rubber: { roughness: 0.92 }, wood: { roughness: 0.6, clearcoat: 0.25 } };
// rounded, machined-looking edges on every part
const geo = (shape, w, h, d) => {
  if (shape === 'ring') return new THREE.TorusGeometry(w / 2 - h / 2, h / 2, 32, 160).rotateX(Math.PI / 2);
  const b = Math.min(h * 0.22, w * 0.05, 0.07);
  if (shape === 'cyl') { const R = w / 2, pts = [new THREE.Vector2(0, -h / 2)]; for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(R - b + Math.cos(a) * b, -h / 2 + b + Math.sin(a) * b)); } for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; pts.push(new THREE.Vector2(R - b + Math.cos(a) * b, h / 2 - b + Math.sin(a) * b)); } pts.push(new THREE.Vector2(0, h / 2));
    // separate flat faces from the rounded edge so the shading stays crisp
    return creased(new THREE.LatheGeometry(pts, 160)); }
  const rad = Math.min(w, d) * 0.09, x = w / 2 - b, z = d / 2 - b, s = new THREE.Shape();
  s.moveTo(-x + rad, -z); s.lineTo(x - rad, -z); s.quadraticCurveTo(x, -z, x, -z + rad); s.lineTo(x, z - rad); s.quadraticCurveTo(x, z, x - rad, z); s.lineTo(-x + rad, z); s.quadraticCurveTo(-x, z, -x, z - rad); s.lineTo(-x, -z + rad); s.quadraticCurveTo(-x, -z, -x + rad, -z);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.002, h - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 5, curveSegments: 16 }); g.rotateX(-Math.PI / 2); g.translate(0, -(h - 2 * b) / 2, 0); return creased(g);
};
function creased(g, deg = 40) {
  const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals();
  const p = n.attributes.position, nr = n.attributes.normal, map = new Map(), key = (i) => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`, cos = Math.cos(deg * Math.PI / 180), out = new Float32Array(p.count * 3), a = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const k = key(i); (map.get(k) || map.set(k, []).get(k)).push(i); }
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(nr, i); const sum = new THREE.Vector3(); for (const j of map.get(key(i))) { c.fromBufferAttribute(nr, j); if (a.dot(c) > cos) sum.add(c); } sum.normalize(); out.set([sum.x, sum.y, sum.z], i * 3); }
  n.setAttribute('normal', new THREE.BufferAttribute(out, 3)); return n;
}
// fine surface grain so metals and matte parts do not look like flat plastic
function grainTex(brushed, seed) { const L = CM.layer(512, 512), c = L.getContext('2d'), r = rng('mat' + seed); c.fillStyle = '#c8c8c8'; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < (brushed ? 2600 : 9000); i++) { const v = 150 + r() * 105 | 0; c.fillStyle = `rgba(${v},${v},${v},${brushed ? 0.45 : 0.35})`; if (brushed) c.fillRect(r() * 512 - 80, r() * 512, 40 + r() * 220, 1); else c.fillRect(r() * 512, r() * 512, 2, 2); }
  const t = new THREE.CanvasTexture(L); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
function part3(g, color, mat, seed) {
  const o = Object.assign({}, MATS[mat] || MATS.matte), m = new THREE.MeshPhysicalMaterial(Object.assign({ color: new THREE.Color(color).convertSRGBToLinear(), transparent: !!o.transparent }, o, { emissive: new THREE.Color(o.emissive || '#000000').convertSRGBToLinear() }));
  if (mat !== 'glass' && mat !== 'screen') { m.roughnessMap = grainTex(mat === 'metal', seed); m.roughness = Math.min(1, m.roughness * 1.2); }
  const mesh = new THREE.Mesh(g, studioLit(m)); mesh.castShadow = mat !== 'glass'; mesh.receiveShadow = true; return mesh;
}
// a small photo studio, evaluated per pixel: softboxes that the metals and gloss coats reflect
const STUDIO = `
float softbox(vec3 d, vec3 c, vec2 half_, float soft){ c=normalize(c); vec3 ax=normalize(cross(vec3(0.0,1.0,0.001),c)), ay=cross(c,ax); float z=dot(d,c); if(z<=0.0) return 0.0; vec2 q=vec2(dot(d,ax),dot(d,ay))/z; vec2 e=smoothstep(half_+soft,half_-soft,abs(q)); return e.x*e.y; }
vec3 studio(vec3 d, float rough){ float s=0.04+rough*rough*1.4, k=1.0/(1.0+rough*rough*1.6);
  vec3 c=mix(vec3(0.05,0.055,0.07), vec3(0.42,0.46,0.56), smoothstep(-0.5-rough,0.9,d.y));
  c+=vec3(1.0)*1.35*k*softbox(d,vec3(0.1,1.0,0.25),vec2(0.75,0.45),s);
  c+=vec3(0.82,0.89,1.0)*1.9*k*softbox(d,vec3(-1.0,0.35,0.5),vec2(0.22,1.1),s);
  c+=vec3(1.0,0.86,0.7)*1.5*k*softbox(d,vec3(1.0,0.35,-0.2),vec2(0.18,1.1),s);
  c+=vec3(1.0)*0.9*k*softbox(d,vec3(0.5,0.25,1.0),vec2(0.9,0.12),s);
  c+=vec3(0.45,0.62,1.0)*1.6*k*softbox(d,vec3(-0.4,0.4,-1.0),vec2(0.2,1.0),s); return c; }
`;
function studioLit(m) {
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('void main() {', STUDIO + 'void main() {').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    { vec3 Rw = inverseTransformDirection(reflect(-geometry.viewDir, geometry.normal), viewMatrix); vec3 Nw = inverseTransformDirection(geometry.normal, viewMatrix);
      float nv = clamp(dot(geometry.normal, geometry.viewDir), 0.0, 1.0); float ro = material.specularRoughness;
      vec3 Fr = material.specularColor + (vec3(1.0) - material.specularColor) * pow(1.0 - nv, 5.0) * (1.0 - ro);
      reflectedLight.indirectSpecular += studio(Rw, ro) * Fr * 0.85;
      reflectedLight.indirectDiffuse += studio(Nw, 1.0) * material.diffuseColor * 0.55; }`); };
  return m;
}
let G = null;
function init3() {
  const r = makeGL(); if (!r) return null;
  const s = new THREE.Scene(); s.background = new THREE.Color(C.bg);
  const camera = new THREE.PerspectiveCamera(32, W / H, 0.1, 200);
  r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95;
  const L = lights3(s, { hemi: ['#dfe8ff', '#1a1f2c', 0.25], dir: ['#fff6ea', 1.3, 4, 10, 6], shadow: 6 + H_OPEN }); L.dir.shadow.mapSize.set(2048, 2048); L.dir.shadow.camera.far = 90 + H_OPEN * 4; L.dir.shadow.radius = 4; L.dir.shadow.bias = -0.0005;
  const back = new THREE.DirectionalLight('#5d8dff', 0.9); back.position.set(-7, 4, -6); s.add(back);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.45 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.4; floor.receiveShadow = true; s.add(floor);
  { const S2 = CM.layer(256, 256), c = S2.getContext('2d'); c.fillStyle = rg(c, 128, 128, 0, 128, [[0, 'rgba(0,0,0,0.75)'], [0.55, 'rgba(0,0,0,0.3)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, 256, 256); const ao = new THREE.Mesh(new THREE.PlaneGeometry(OBJ.w * KS * 1.7, OBJ.d * KS * 1.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(S2), transparent: true, depthWrite: false })); ao.rotation.x = -Math.PI / 2; ao.position.y = -0.39; s.add(ao); }
  const grp = new THREE.Group(); s.add(grp); const glow = [];
  const layers = PARTS.map((p, i) => {
    const g = new THREE.Group(), shape = p.shape || OBJ.shape, w = (p.w || OBJ.w) * KS, d = (p.d || OBJ.d) * KS, h = p.h * KS;
    const m = put(g, part3(geo(shape, w, h, d), p.color, p.mat, i), 0, h / 2, 0);
    const dets = (p.details || []).map((q) => { const dh = (q.h || 0.1) * KS; return put(g, part3(geo(q.shape || 'box', (q.w || 0.3) * KS, dh, (q.d || q.w || 0.3) * KS), q.color || '#111317', q.mat || 'plastic', i + 40), (q.x || 0) * KS, h + dh / 2, (q.z || 0) * KS); });
    g.userData = { w, d, h, shape, mesh: m, dets }; grp.add(g); return g;
  });
  if (CONTENT.hi) { const L0 = layers[CONTENT.hi.part]; if (L0) { const tgt = CONTENT.hi.detail != null ? L0.userData.dets[CONTENT.hi.detail] : L0.userData.mesh; if (tgt) glow.push(tgt); } }
  return { r, s, camera, grp, layers, glow };
}
function pose(t) {
  G.grp.rotation.set(0, -0.75 + t * 0.12, 0);
  PARTS.forEach((p, i) => { G.layers[i].position.y = layerY(t, i); });
  if (TL.hi) { const hi = span(t, TL.hi[0], TL.hi[0] + 0.4) * (1 - span(t, TL.hi[1], TL.hi[1] + 0.3)); G.glow.forEach((m) => { m.material.emissive.set(CONTENT.hi.glow || '#ff8a00'); m.material.emissiveIntensity = hi * (0.35 + 0.25 * Math.sin(t * 8)); }); }
  const open = Math.max(...PARTS.map((p, i) => sepP(t, i))), z = TL.hi ? lerp(1, 0.93, span(t, TL.hi[0], TL.hi[0] + 1.2) * (1 - span(t, TL.hi[1], TL.hi[1] + 0.6))) : 1;
  const f = Math.max(1.5, (lerp(CLOSED.H, H_OPEN, open) + 2.6) / 4.1), hy = lerp(CLOSED.H, H_OPEN, open);
  G.camera.position.set(9.5 * z * f, (lerp(5.2, 7.6, open) * f + hy * 0.15) * z, 11 * z * f); G.camera.lookAt(lerp(0.3, 1.25, open) * f, hy * 0.5 + lerp(0.3, -0.1, open) * f, 0);
}
function overlay(c, t) {
  const P = !!window.__poster, tt = P ? 99 : t, w1 = words(CONTENT.title1), w2 = words(CONTENT.title2);
  wordLine(c, w1.map((w, i) => [w, TL.title[Math.min(i, 1)] + Math.max(0, i - 1) * 0.12]), 46, 236, HEAD(68), C.ink, tt);
  wordLine(c, w2.map((w, i) => [w, TL.title[2] + i * 0.12]), 46, 316, HEAD(68), C.blue, tt);
  const step = NP > 1 ? Math.min(110, 360 / (NP - 1)) : 0, y0 = 410;
  if (G) PARTS.forEach((p, i) => {
    const sp = sepP(t, i), lp = inn(t, TL.sepAt[i] + 0.3, 0.5) * clamp(sp * 1.4); if (lp <= 0) return;
    const u = G.layers[i].userData, v = u.shape === 'box' ? new THREE.Vector3(u.w / 2, u.h, -u.d / 2) : new THREE.Vector3(u.w / 2, u.h, 0); G.layers[i].localToWorld(v);
    const [ax, ay] = proj3(G.camera, v), ty = y0 + i * step;
    c.save(); c.globalAlpha = lp; leader(c, ax, ay, 476, ty, C.line, 2, lp); txt(c, String(i + 1).padStart(2, '0'), 490, ty - 10, { f: MONO(22), c: C.blue }); txt(c, String(p.name).toUpperCase(), 490, ty + 22, { f: MONO(NP > 6 ? 22 : 24), c: C.ink }); c.restore();
  });
  if (TL.hi && !P) { const p = pop(t, TL.hi[0] + 0.3, 0.45, 2), o = 1 - span(t, TL.hi[1], TL.hi[1] + 0.3); if (p > 0 && o > 0) { c.save(); c.globalAlpha = o; c.translate(360, 880); c.scale(p, p); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 30; c.shadowOffsetY = 10; rr(c, -320, -72, 640, 144, 26); c.fillStyle = 'rgba(244,246,251,0.97)'; c.fill(); c.shadowColor = 'transparent';
    txt(c, String(CONTENT.hi.label || '').toUpperCase(), -280, -16, { f: MONO(22), c: '#2f6bff', ls: 2 }); txt(c, CONTENT.hi.text || '', -280, 42, { f: HEAD(textW(c, CONTENT.hi.text || '', HEAD(52)) > 560 ? 42 : 52), c: '#14171f' }); c.restore(); } }
  if (TL.take && !P) { const a = words(CONTENT.take.line1), b = words(CONTENT.take.line2);
    wordLine(c, a.map((w, i) => [w, TL.take[0] + i * 0.1]), 360, 880, HEAD(72), C.ink, t, { a: 'center' });
    wordLine(c, b.map((w, i) => [w, TL.take[1] + i * 0.12, i === b.length - 1 ? C.blue : null]), 360, 964, HEAD(72), C.ink, t, { a: 'center' }); }
}
function styleFrame(ctx, t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
  if (!G) G = init3();
  fillAll(ctx, lg(ctx, 0, 0, 0, H, [[0, '#0b0e15'], [1, '#141a26']]));
  ctx.fillStyle = rg(ctx, W * 0.45, H * 0.47, 0, H * 0.55, [[0, 'rgba(96,126,185,0.42)'], [0.55, 'rgba(48,66,108,0.18)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(0, 0, W, H);
  { const r = rng('dust'); for (let i = 0; i < 70; i++) { const x = r() * W, y = (r() * H - t * (4 + r() * 10) + H * 4) % H, rad = 0.6 + r() * r() * 3.4; ctx.fillStyle = `rgba(170,200,255,${0.05 + r() * 0.16})`; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill(); } }
  if (G) { pose(t); G.s.background = null; G.r.render(G.s, G.camera); ctx.drawImage(G.r.domElement, 0, 0); }
  bloom(ctx, 0.3, 0.76); overlay(ctx, t); vignette(ctx, 0.35); grain(ctx, t, 0.025);
}
// ---------- sound: clean pad, servo whir + click per part, ticks for labels, hum + chime highlight, snap-back thud ----------
function styleBed(k, D) { padBed(k, 0, D, { bpm: 96, chords: [['E3', 'G#3', 'B3', 'D#4'], ['C#3', 'E3', 'G#3', 'B3'], ['A2', 'C#3', 'E3', 'G#3'], ['B2', 'D#3', 'F#3', 'A3']], hats: [1.8, D - 2], gain: 0.9 }); }
function styleScore(k) {
  const nw = words(CONTENT.title1).length + words(CONTENT.title2).length; for (let i = 0; i < nw; i++) SND.tick1(k, Math.min(TL.title[2] + 0.4, TL.title[0] + i * 0.15), -0.3, 0.8);
  PARTS.forEach((p, i) => { const t0 = TL.sepAt[i]; k.voice(t0, { type: 'sawtooth', f: [[0, 180 + i * 30], [0.45, 300 + i * 40]], dur: 0.5, gain: 0.05, a: 0.05, filter: 'lowpass', ff: 1400, pan: 0.2, soft: true }); k.play('click', t0 + 0.5, { gain: 0.5, pan: 0.2 }); SND.tick1(k, t0 + 0.35, 0.5, 0.7); });
  if (TL.hi) { k.voice(TL.hi[0], { f: 'A2', dur: 3, gain: 0.08, a: 0.4, hold: 2, filter: 'lowpass', ff: 400 }); SND.chime(k, TL.hi[0] + 0.3, 0, 1.1, ['E6', 'B6']); }
  k.voice(TL.collapse[0], { type: 'sawtooth', f: [[0, 420], [0.8, 160]], dur: 0.85, gain: 0.06, a: 0.05, filter: 'lowpass', ff: 1200 }); SND.thud(k, TL.collapse[1], 0.9); k.play('click', TL.collapse[1], { gain: 0.6 });
  if (TL.take) { [TL.take[0], TL.take[0] + 0.1, TL.take[1], TL.take[1] + 0.12].forEach((t) => SND.tick1(k, t, 0, 0.9)); SND.chord(k, TL.take[1] + 0.2, ['E4', 'G#4', 'B4', 'E5'], 1.1); }
}
