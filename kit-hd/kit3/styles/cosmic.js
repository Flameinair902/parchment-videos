// =====================================================================================================
// STYLE: Cosmic Scale (content-driven, kit v3)
// True-scale bodies in a starfield, painted textures, and a log-scale camera that pulls back beat by beat.
// =====================================================================================================
const C = { bg: '#02030a', ink: '#ffffff', accent: '#ffcf8a', label: '#d8ecff', sun: '#ffb347' };
const HEAD = (px) => `700 ${px}px "Space Grotesk", system-ui, sans-serif`, MONO = (px, w = 500) => `${w} ${px}px "JetBrains Mono", ui-monospace, monospace`;
const TL = makeTL(CONTENT);
const CAP = { y: 960, font: HEAD(44), fg: '#ffffff', hi: C.accent, stroke: 'rgba(2,3,10,0.9)', sw: 10 };
const words = (s) => String(s || '').split(/\s+/).filter(Boolean);
const STARRY = (p) => p === 'sun' || p === 'star';
// lay the bodies side by side at true relative radius
const BODIES = (() => {
  const B = CONTENT.bodies.map((b) => Object.assign({ paint: 'rocky' }, b)); let minL = -B[0].r, maxR = B[0].r; B[0].x = 0;
  for (let i = 1; i < B.length; i++) { const b = B[i], gap = 0.05 * b.r + 0.35 * B[i - 1].r + 0.5 * B[0].r;
    if (b.left) { b.x = minL - gap - b.r; minL = b.x - b.r; } else { b.x = maxR + gap + b.r; maxR = b.x + b.r; } }
  return B;
})();
const EXT = Math.max(...BODIES.map((b) => Math.abs(b.x) + b.r));
// framing for beat i: everything shown so far fits the frame
function frameFor(i) {
  const sh = BODIES.slice(0, i + 1), minL = Math.min(...sh.map((b) => b.x - b.r)), maxR = Math.max(...sh.map((b) => b.x + b.r)), maxD = Math.max(...sh.map((b) => 2 * b.r));
  const dist = Math.max(((maxR - minL) * 1.22) / (2 * Math.tan(20 * Math.PI / 180) * (W / H)), (maxD * 1.5) / (2 * Math.tan(20 * Math.PI / 180)));
  const lx = (minL + maxR) / 2; return [lx - dist * 0.01, Math.log10(dist), lx];
}
const CAM = (() => {
  const r0 = BODIES[0].r, K = [[0, 0, Math.log10(r0 * 3.6), 0], [BODIES.length > 1 ? TL.pulls[0][0] : TL.D, 0.02 * r0, Math.log10(r0 * 3.9), 0]];
  for (let i = 1; i < BODIES.length; i++) { const f = frameFor(i); K.push([TL.beats[i], ...f]); const nx = i + 1 < BODIES.length ? TL.pulls[i][0] : TL.D; K.push([nx, f[0], f[1] + (nx === TL.D ? 0.035 : 0), f[2]]); }
  return K;
})();
const camAt = (t) => { const [x, lz, lx] = track(CAM, t); return [x, Math.pow(10, lz), lx]; };
const counterAt = (t) => { const k = CONTENT.counter, step = k.step || Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, k.to))) - 3)); return Math.round(lerp(k.from || 0, k.to, ez.out3(span(t, TL.count[0], TL.count[1]))) / step) * step; };
const fmtN = (v) => (CONTENT.counter && CONTENT.counter.decimals ? v.toFixed(CONTENT.counter.decimals) : Math.round(v).toLocaleString('en-US'));
// ---------- planet surfaces, generated on the GPU once, and the lighting around them ----------
const NOISE = `
vec4 perm(vec4 x){return mod(((x*34.0)+1.0)*x,289.0);}
float sn(vec3 v){const vec2 C=vec2(1.0/6.0,1.0/3.0);vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g,l.zxy);vec3 i2=max(g,l.zxy);vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-0.5;i=mod(i,289.0);
vec4 p=perm(perm(perm(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));vec4 j=p-49.0*floor(p/49.0);vec4 x_=floor(j/7.0);vec4 y_=floor(j-7.0*x_);vec4 x=(x_*2.0+0.5)/7.0-1.0;vec4 y=(y_*2.0+0.5)/7.0-1.0;vec4 h=1.0-abs(x)-abs(y);
vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
vec3 p0=vec3(a0.xy,h.x),p1=vec3(a0.zw,h.y),p2=vec3(a1.xy,h.z),p3=vec3(a1.zw,h.w);vec4 nr=1.79284291400159-0.85373472095314*vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3));p0*=nr.x;p1*=nr.y;p2*=nr.z;p3*=nr.w;
vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m*=m;return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}
float fbm(vec3 p){float a=0.5,s=0.0;for(int i=0;i<6;i++){s+=a*sn(p);p=p*2.03+1.7;a*=0.5;}return s;}
vec3 h3(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return fract(sin(p)*43758.5453);}
// nearest jittered cell point: distance and a random id
vec2 cell(vec3 p){vec3 i=floor(p),f=fract(p);float d=9.0,id=0.0;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 g=vec3(x,y,z),o=h3(i+g);float e=length(g+o-f);if(e<d){d=e;id=h3(i+g+7.3).x;}}return vec2(d,id);}
`;
const HEAD_FRAG = `precision highp float; varying vec2 vUv; uniform float seed; uniform vec3 cols[6]; uniform float spot;
vec3 dirOf(vec2 uv){float ph=uv.x*6.2831853, th=(1.0-uv.y)*3.14159265;return vec3(-cos(ph)*sin(th),cos(th),sin(ph)*sin(th));}
vec3 pal(float q){q=clamp(q,0.0,0.999)*5.0;int i=int(floor(q));float f=smoothstep(0.0,1.0,fract(q));vec3 a=cols[0],b=cols[1];for(int k=0;k<5;k++){if(k==i){a=cols[k];b=cols[k+1];}}return mix(a,b,f);}` + NOISE;
const FRAGS = {
  gas: `void main(){vec3 d=dirOf(vUv)+seed;vec3 p=dirOf(vUv);float w=fbm(d*vec3(2.2,7.0,2.2));float w2=fbm(d*vec3(5.0,16.0,5.0)+w*2.0);
    float lat=p.y+w*0.075+w2*0.028;float q=0.5+0.5*sin(lat*15.0+2.5*sin(lat*6.3));q=mix(q,0.5+0.5*sin(lat*37.0),0.3);
    vec3 c=pal(q+w2*0.22);c*=0.93+0.16*fbm(d*vec3(9.0,40.0,9.0));c=mix(c,c*0.72,smoothstep(0.6,1.0,abs(p.y)));
    if(spot>0.5){vec3 s=normalize(vec3(0.25,-0.33,0.9));vec3 r=p-s;float e=length(r*vec3(1.0,1.9,1.0));float sw=fbm(p*14.0+vec3(sin(atan(r.y,r.x)*2.0+e*40.0)));
      c=mix(c,vec3(0.72,0.32,0.2)*(0.9+0.45*sw),smoothstep(0.25,0.13,e+w2*0.03));c=mix(c,vec3(0.96,0.9,0.8),0.6*smoothstep(0.05,0.0,abs(e-0.26)));}
    gl_FragColor=vec4(c,1.0);}`,
  rocky: `float craters(vec3 p,out float ray){float h=0.0;ray=0.0;float f=4.0,a=1.0;for(int i=0;i<4;i++){vec2 c=cell(p*f+float(i)*9.1);float r=0.18+0.3*c.y;if(c.y>0.45){float x=c.x/r;h+=a*(smoothstep(1.0,0.0,x)*-0.7+exp(-pow((x-1.0)*5.0,2.0))*0.55);if(c.y>0.94)ray+=a*smoothstep(3.0,0.9,x)*smoothstep(0.7,1.0,x);}f*=2.2;a*=0.62;}return h;}
    uniform float heightPass,maria,caps;
    void main(){vec3 p=dirOf(vUv);vec3 d=p+seed;float ray;float cr=craters(d,ray);float rough=fbm(d*9.0);float m=smoothstep(0.02,0.3,fbm(d*1.5))*maria;
      if(heightPass>0.5){gl_FragColor=vec4(vec3(clamp(0.5+cr*0.3*(1.0-m*0.6)+rough*0.12,0.0,1.0)),1.0);return;}
      vec3 c=cols[0]*(0.92+0.34*fbm(d*3.0)+0.18*fbm(d*24.0));c=mix(c,c*0.55,m);c*=1.0+cr*0.16;c+=ray*0.16;
      if(caps>0.5)c=mix(c,vec3(0.95,0.96,0.98),smoothstep(0.84,0.9,abs(p.y)+rough*0.06));gl_FragColor=vec4(c,1.0);}`,
  star: `void main(){vec3 d=dirOf(vUv)+seed;float w=fbm(d*5.0);vec2 g=cell(d*42.0+w*1.5);float big=fbm(d*2.5+w);
      vec3 c=cols[0]*(0.86+0.5*big);c+=vec3(0.28,0.2,0.08)*smoothstep(0.7,0.0,g.x);c*=0.9+0.2*g.y;
      float sp=smoothstep(0.52,0.66,fbm(d*3.2+11.0));c=mix(c,cols[0]*0.3,sp*0.85);gl_FragColor=vec4(c,1.0);}`,
  cloud: `void main(){vec3 p=dirOf(vUv);vec3 d=p+seed;vec3 w=vec3(fbm(d*3.0),fbm(d*3.0+5.0),fbm(d*3.0+9.0));
      float c=fbm(d*vec3(3.5,6.0,3.5)+w*1.8);float a=smoothstep(0.02,0.55,c)+0.35*smoothstep(0.1,0.6,fbm(d*16.0+w*3.0))*smoothstep(-0.15,0.2,c);
      a*=0.75+0.25*smoothstep(0.0,0.25,abs(abs(p.y)-0.25));gl_FragColor=vec4(vec3(1.0),clamp(a,0.0,0.92));}`,
  sky: `void main(){vec3 p=dirOf(vUv);vec3 n=normalize(vec3(0.5,0.75,0.43));float band=exp(-pow(dot(p,n)*3.2,2.0));float c=fbm(p*3.0),c2=fbm(p*9.0+c*2.0);
      vec3 col=vec3(0.010,0.013,0.034);col+=band*(vec3(0.17,0.14,0.22)*smoothstep(-0.2,0.7,c)+vec3(0.15,0.17,0.27)*smoothstep(0.0,0.8,c2));col*=1.0-0.75*band*smoothstep(0.05,0.45,fbm(p*6.0+3.0));
      col+=vec3(0.05,0.02,0.07)*smoothstep(0.1,0.7,fbm(p*1.6+8.0));gl_FragColor=vec4(col,1.0);}`
};
function bake(r, kind, o = {}) {
  const w = o.w || 2048, h = w / 2;
  const rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping, depthBuffer: false });
  const cols = (o.colors || ['#999999']).slice(); while (cols.length < 6) cols.push(cols[cols.length % Math.max(1, (o.colors || [1]).length)]);
  const mat = new THREE.ShaderMaterial({ uniforms: { seed: { value: o.seed || 0 }, cols: { value: cols.slice(0, 6).map((c) => new THREE.Color(c)) }, spot: { value: o.spot ? 1 : 0 }, heightPass: { value: o.height ? 1 : 0 }, maria: { value: o.maria ? 1 : 0 }, caps: { value: o.caps ? 1 : 0 } },
    vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}', fragmentShader: HEAD_FRAG + FRAGS[kind], blending: THREE.NoBlending, depthTest: false });
  const sc = new THREE.Scene(); sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  r.setRenderTarget(rt); r.render(sc, new THREE.Camera()); r.setRenderTarget(null);
  rt.texture.anisotropy = 8; return rt.texture;
}
const srgb = (t) => { t.encoding = THREE.sRGBEncoding; return t; };
function imgTex(img, invertRough) {
  const L = CM.layer(invertRough ? 1024 : img.naturalWidth, invertRough ? 512 : img.naturalHeight), c = L.getContext('2d');
  if (invertRough) c.filter = 'invert(1) brightness(1.0)';
  c.drawImage(img, 0, 0, L.width, L.height);
  if (invertRough) { c.filter = 'none'; c.globalCompositeOperation = 'lighten'; c.fillStyle = '#6a6a6a'; c.fillRect(0, 0, L.width, L.height); }
  const t = new THREE.CanvasTexture(L); t.anisotropy = 8; return t;
}
// thin shell of light around a body; brighter on the sunlit side
function atmosphere(b, color, strength, width, sunDir) {
  const R = b.r * (1 + width);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Vector3(b.x, 0, 0) }, r0: { value: b.r }, r1: { value: R }, col: { value: new THREE.Color(color) }, k: { value: strength }, sun: { value: sunDir.clone().normalize() } },
    vertexShader: 'varying vec3 w; void main(){vec4 p=modelMatrix*vec4(position,1.0);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'uniform vec3 c,col,sun;uniform float r0,r1,k;varying vec3 w;void main(){vec3 d=normalize(w-cameraPosition),o=c-cameraPosition;float t=dot(o,d);vec3 q=cameraPosition+d*t-c;float b=length(q);float a=pow(clamp((r1-b)/(r1-r0),0.0,1.0),2.2);float lit=clamp(dot(normalize(q),sun)*0.75+0.55,0.0,1.0);gl_FragColor=vec4(col*a*lit*k,1.0);}' });
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 48), mat); m.position.set(b.x, 0, 0); return m;
}
function rim(b, color, strength, sunDir) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { col: { value: new THREE.Color(color) }, k: { value: strength }, sun: { value: sunDir.clone().normalize() } },
    vertexShader: 'varying vec3 n,w; void main(){vec4 p=modelMatrix*vec4(position,1.0);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'uniform vec3 col,sun;uniform float k;varying vec3 n,w;void main(){vec3 v=normalize(cameraPosition-w);float f=pow(1.0-clamp(dot(n,v),0.0,1.0),2.8);float lit=smoothstep(-0.25,0.55,dot(n,sun));gl_FragColor=vec4(col*f*lit*k,1.0);}' });
  const m = new THREE.Mesh(new THREE.SphereGeometry(b.r * 1.004, 128, 64), mat); m.position.set(b.x, 0, 0); return m;
}
function ringMesh(b, sunDir) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { R: { value: b.r }, c: { value: new THREE.Vector3(b.x, 0, 0) }, col: { value: new THREE.Color(b.ring) }, sun: { value: sunDir.clone().normalize() } },
    vertexShader: 'varying vec2 q; varying vec3 w; void main(){q=position.xy;vec4 p=modelMatrix*vec4(position,1.0);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform float R;uniform vec3 c,col,sun;varying vec2 q;varying vec3 w;
      float h(float x){return fract(sin(x*91.3458)*47453.5453);} float n1(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.0),f*f*(3.0-2.0*f));}
      float band(float r,float a,float b){return smoothstep(a,a+0.012,r)*(1.0-smoothstep(b-0.012,b,r));}
      void main(){float r=length(q)/R;float d=band(r,1.24,1.53)*0.28+band(r,1.53,1.95)*0.92+band(r,1.95,2.03)*0.08+band(r,2.03,2.27)*0.7;d*=1.0-0.85*band(r,2.20,2.235);
        float fine=0.55+0.45*n1(r*90.0)+0.25*(n1(r*260.0)-0.5);d*=clamp(fine,0.0,1.15);
        vec3 o=w-c;float t=dot(-o,sun);float miss=length(o+sun*t);float sh=(t>0.0)?smoothstep(R*0.97,R*1.03,miss):1.0;
        vec3 k=col*mix(vec3(0.75,0.7,0.68),vec3(1.25,1.18,1.05),n1(r*23.0))*(0.2+0.95*sh);gl_FragColor=vec4(k,clamp(d,0.0,0.96));}` });
  return new THREE.Mesh(new THREE.RingGeometry(b.r * 1.22, b.r * 2.3, 256, 1), mat);
}
function corona(b) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { t: { value: 0 }, k: { value: 0 }, col: { value: new THREE.Color(b.color || '#ff8a2a') } },
    vertexShader: 'varying vec2 q; void main(){q=uv*2.0-1.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform float t,k;uniform vec3 col;varying vec2 q;' + NOISE + 'void main(){float r=length(q)*2.6;float a=atan(q.y,q.x);float n=fbm(vec3(cos(a)*3.0,sin(a)*3.0,r*1.6-t*0.12));float g=exp(-max(r-1.0,0.0)*3.2)*(0.75+0.55*n)+0.22*exp(-max(r-1.0,0.0)*1.2);g*=smoothstep(0.97,1.0,r)*(1.0-smoothstep(2.1,2.6,r));gl_FragColor=vec4(col*g*k,1.0);}' });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(b.r * 5.2, b.r * 5.2), mat); m.position.set(b.x, 0, 0); return m;
}
function starfield(n, seed, size) {
  const r = rng(seed), pos = [], col = [], sz = [];
  for (let i = 0; i < n; i++) { const th = r() * TAU, ph = Math.acos(2 * r() - 1), m = Math.pow(r(), 6), k = 0.25 + 0.75 * m, hue = r(); pos.push(Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph));
    col.push(k * (hue > 0.8 ? 1 : 0.85), k * 0.9, k * (hue < 0.25 ? 0.8 : 1)); sz.push((1.2 + m * 5.5) * size); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('sz', new THREE.Float32BufferAttribute(sz, 1));
  return new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true,
    vertexShader: 'attribute float sz; varying vec3 c; void main(){c=color;gl_PointSize=sz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'varying vec3 c; void main(){float d=length(gl_PointCoord-0.5)*2.0;float a=pow(clamp(1.0-d,0.0,1.0),1.6);gl_FragColor=vec4(c*a*1.6,1.0);}' }));
}
let G = null;
function init3() {
  const r = makeGL(); if (!r) return null; r.shadowMap.enabled = false; r.outputEncoding = THREE.sRGBEncoding;
  const s = new THREE.Scene(); s.background = new THREE.Color('#010207');
  const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 1000);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { map: { value: bake(r, 'sky', { w: 2048 }) } }, vertexShader: 'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}', fragmentShader: 'uniform sampler2D map; varying vec2 vUv; void main(){gl_FragColor=texture2D(map,vUv);}' })); sky.renderOrder = -2; s.add(sky);
  const stars = starfield(3200, 21, HD); stars.renderOrder = -1; s.add(stars);
  s.add(new THREE.AmbientLight('#8ea6d8', 0.07));
  const star = BODIES.find((b) => STARRY(b.paint));
  const sunDir = star ? new THREE.Vector3(star.x < BODIES[0].x ? -1 : 1, 0.25, 0.55) : new THREE.Vector3(-0.75, 0.4, 0.55);
  const sun = new THREE.DirectionalLight('#fff4e6', 1.5); sun.position.copy(sunDir); s.add(sun);
  const meshes = [], clouds = [], coronas = [];
  BODIES.forEach((b, i) => {
    const seed = i * 7.31 + 1.3; let mat;
    const sphere = new THREE.SphereGeometry(b.r, 160, 96);
    if (STARRY(b.paint)) {
      const tex = bake(r, 'star', { colors: [b.color || (b.paint === 'sun' ? '#ff9a2e' : '#ff6a30')], seed });
      mat = new THREE.ShaderMaterial({ uniforms: { map: { value: tex } }, vertexShader: 'varying vec2 vUv; varying vec3 n,v; void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.0);v=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
        fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying vec3 n,v; void main(){float mu=clamp(dot(normalize(n),normalize(v)),0.0,1.0);vec3 c=texture2D(map,vUv).rgb*(0.55+0.65*pow(mu,0.6));c+=vec3(0.25,0.14,0.02)*pow(mu,3.0);gl_FragColor=vec4(c,1.0);}' });
    } else if (b.paint === 'earth') {
      const day = srgb(imgTex(TEXIMG.earth));
      mat = new THREE.MeshStandardMaterial({ map: day, roughnessMap: imgTex(TEXIMG.water, true), roughness: 0.95, metalness: 0.0, emissive: new THREE.Color('#ffffff'), emissiveMap: day, emissiveIntensity: 0.05 });
    } else if (b.paint === 'gas' || b.paint === 'ice') {
      const cols = b.colors || (b.paint === 'ice' ? ['#bfe9f0', '#a6dbe8', '#cdeff3', '#98cfe0', '#c4eaf0', '#a9dce9'] : ['#d9b38c', '#a9744e', '#f1dfc4', '#c48d5c', '#ead0a9', '#97684a']);
      mat = new THREE.MeshStandardMaterial({ map: srgb(bake(r, 'gas', { colors: cols, seed: b.paint === 'ice' ? seed * 0.3 : seed, spot: b.spot })), roughness: 1 });
    } else {
      const o = { colors: [b.color || '#9a9a9a'], seed, maria: b.paint === 'moon', caps: b.caps };
      mat = new THREE.MeshStandardMaterial({ map: srgb(bake(r, 'rocky', o)), bumpMap: bake(r, 'rocky', Object.assign({ height: true }, o)), bumpScale: b.r * 0.035, roughness: 0.98 });
    }
    const m = new THREE.Mesh(sphere, mat); m.position.set(b.x, 0, 0); m.rotation.x = 0.12; s.add(m); meshes.push(m);
    if (b.paint === 'earth') {
      const cl = new THREE.Mesh(new THREE.SphereGeometry(b.r * 1.008, 160, 96), new THREE.MeshStandardMaterial({ map: srgb(bake(r, 'cloud', { seed: 4.2 })), transparent: true, depthWrite: false, roughness: 1 })); cl.position.copy(m.position); cl.rotation.x = 0.12; s.add(cl); clouds.push(cl);
      s.add(rim(b, '#4aa8ff', 0.95, sunDir)); s.add(atmosphere(b, '#3d97ff', 1.25, 0.065, sunDir));
    } else if (b.paint === 'gas' || b.paint === 'ice') { const tint = b.paint === 'ice' ? '#8fe4ff' : '#ffd7a8'; s.add(rim(b, tint, 0.45, sunDir)); s.add(atmosphere(b, tint, 0.45, 0.04, sunDir)); }
    if (STARRY(b.paint)) { const c = corona(b); s.add(c); coronas.push({ c, i }); }
    if (b.ring) { const rg2 = ringMesh(b, sunDir); rg2.position.set(b.x, 0, 0); rg2.rotation.set(-Math.PI / 2 + 0.38, 0.1, 0); s.add(rg2); }
  });
  return { r, s, camera, meshes, stars, sky, clouds, coronas };
}
function pose(t) {
  const [x, d, lx] = camAt(t), sway = Math.sin(t * 0.33) * 0.11, push = 1.04 - 0.08 * (t / TL.D);
  G.camera.position.set(x + d * sway * push, d * (0.14 + 0.06 * Math.sin(t * 0.27 + 1)) * push, d * Math.cos(sway) * push); G.camera.lookAt(lx, 0, 0);
  G.camera.near = d * 0.02; G.camera.far = d * 4 + EXT * 3; G.camera.updateProjectionMatrix();
  G.stars.position.copy(G.camera.position); G.stars.scale.setScalar(G.camera.far * 0.8);
  G.sky.position.copy(G.camera.position); G.sky.scale.setScalar(G.camera.far * 0.9); G.sky.rotation.set(0.3, t * 0.004, 0.2);
  G.meshes.forEach((m, i) => { const p = BODIES[i].paint; m.rotation.y = t * (STARRY(p) ? 0.025 : p === 'earth' ? 0.09 : 0.12) + (p === 'earth' ? 3.6 : i); });
  G.clouds.forEach((m) => { m.rotation.y = t * 0.11 + 3.6; });
  G.coronas.forEach(({ c, i }) => { c.quaternion.copy(G.camera.quaternion); c.material.uniforms.t.value = t; c.material.uniforms.k.value = BODIES.length > 1 && i === BODIES.length - 1 ? span(t, TL.reveal + 0.4, TL.reveal + 1.4) : 1; });
}
function overlay(c, t) {
  const P = !!window.__poster, n = BODIES.length, last = BODIES[n - 1];
  // hook title
  { const o = P ? 1 : 1 - span(t, TL.titleOut, TL.titleOut + 0.4); if (o > 0) { c.save(); c.globalAlpha = o; c.fillStyle = lg(c, 0, 0, 0, 460, [[0, 'rgba(2,3,10,0.82)'], [0.72, 'rgba(2,3,10,0.55)'], [1, 'rgba(2,3,10,0)']]); c.fillRect(0, 0, W, 460);
    const tt = P ? -9 : t, w1 = words(CONTENT.title1), w2 = words(CONTENT.title2);
    wordLine(c, w1.map((w, i) => [w, TL.title[Math.min(i, 2)] + Math.max(0, i - 2) * 0.12]), 50, 238, HEAD(78), C.ink, P ? 99 : tt);
    wordLine(c, w2.map((w, i) => [w, TL.title[2] + 0.15 + i * 0.15]), 50, 324, HEAD(78), C.accent, P ? 99 : tt); c.restore(); } }
  // labels
  if (G && !P) BODIES.forEach((b, i) => {
    const p = inn(t, TL.labs[i], 0.5); if (p <= 0) return; const isLast = i === n - 1 && n > 1;
    const [bx, by] = proj3(G.camera, new THREE.Vector3(b.x, 0, 0)), [ex] = proj3(G.camera, new THREE.Vector3(b.x + b.r, 0, 0)), pr = Math.abs(ex - bx);
    if (!isLast && (bx < -200 || bx > W + 200)) return;
    const fadeAt = isLast ? 1e9 : Math.min(i + 2 < n ? TL.pulls[i + 1][0] + 0.6 : 1e9, TL.reveal + 0.3), fade = 1 - span(t, fadeAt, fadeAt + 0.5); if (fade <= 0) return;
    c.save(); c.globalAlpha = p * fade;
    if (pr < 8) { c.setLineDash([5, 6]); c.strokeStyle = C.label; c.lineWidth = 2; c.beginPath(); c.arc(bx, by, 16, 0, TAU); c.stroke(); c.setLineDash([]); }
    const ly = isLast ? 470 : clamp(by - Math.max(pr, 16) - 110, 380, 820), lx = isLast ? 50 : clamp(bx - 10, 40, W - 330);
    if (!isLast) leader(c, bx, by - Math.max(pr, 16) - 4, lx + 30, ly + 44, C.label, 2, p);
    chip(c, String(b.name).toUpperCase(), lx, ly, { f: MONO(26, 700), bg: 'rgba(255,255,255,0.14)', fg: '#fff', stroke: 'rgba(255,255,255,0.45)', ls: 2 }); txt(c, b.size || '', lx + 6, ly + 82, { f: MONO(24), c: C.label, st: 'rgba(2,3,10,0.8)', sw: 6 }); c.restore();
  });
  if (TL.count && !P) { const p = inn(t, TL.count[0] - 0.2, 0.4); if (p > 0) { c.save(); c.globalAlpha = p; const k = CONTENT.counter;
    txt(c, (k.prefix || '') + fmtN(counterAt(t)) + (k.suffix || ''), 50, 330, { f: HEAD(100), c: '#fff', s: 1 + 0.06 * pulse(t, TL.count[1], 0.35), st: 'rgba(2,3,10,0.6)', sw: 8 });
    txt(c, String(k.line || '').toUpperCase(), 54, 384, { f: MONO(24), c: C.accent, ls: 2, st: 'rgba(2,3,10,0.7)', sw: 6 }); c.restore(); } }
  if (TL.take && !P) { const a = words(CONTENT.take.line1), b = words(CONTENT.take.line2);
    c.save(); c.globalAlpha = inn(t, TL.take - 0.1, 0.4); c.fillStyle = lg(c, 0, 760, 0, 1010, [[0, 'rgba(2,3,10,0)'], [0.35, 'rgba(2,3,10,0.6)'], [1, 'rgba(2,3,10,0.6)']]); c.fillRect(0, 760, W, 250); c.restore();
    wordLine(c, a.map((w, i) => [w, TL.take + i * 0.1]), 50, 870, HEAD(60), '#fff', t);
    wordLine(c, b.map((w, i) => [w, TL.take + 0.35 + i * 0.15, i === b.length - 1 ? C.accent : null]), 50, 944, HEAD(60), '#fff', t); }
}
function styleFrame(ctx, t) {
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
  if (!G) G = init3();
  if (G) { pose(t); G.r.render(G.s, G.camera); ctx.drawImage(G.r.domElement, 0, 0); } else fillAll(ctx, C.bg);
  bloom(ctx, 0.55, 0.66); overlay(ctx, t); vignette(ctx, 0.38); grain(ctx, t, 0.03);
}
// ---------- sound: a deep drone and filtered pad, a long low whoosh per pull-back, soft pings, riser into boom ----------
function styleBed(k, D) { k.drone(0, D, { note: 'D1', gain: 1.2 }); padBed(k, 0, D, { bpm: 60, chords: [['D3', 'A3', 'E4'], ['Bb2', 'F3', 'D4'], ['G2', 'D3', 'A3'], ['A2', 'E3', 'C#4']], cut: 800, gain: 0.8 }); }
function styleScore(k) {
  const n = BODIES.length, w1 = words(CONTENT.title1).length + words(CONTENT.title2).length;
  for (let i = 0; i < w1; i++) SND.tick1(k, Math.min(TL.title[2] + 0.45, TL.title[0] + i * 0.15), 0, 0.8);
  TL.pulls.forEach(([a, b], i) => { if (i < n - 2) k.play('whoosh', a, { dur: b - a, gain: 0.45, top: 900, dir: 1 }); });
  TL.labs.forEach((t, i) => { if (i < n - 1 || n === 1) k.voice(t + 0.1, { f: ['A5', 'C6', 'E6', 'G6', 'A6', 'C7'][i % 6], dur: 0.6, gain: 0.07, a: 0.003, verb: 0.4, soft: true }); });
  if (n > 1) { k.play('riser', TL.reveal - 0.2, { dur: 1.2, gain: 0.45 }); k.play('whoosh', TL.reveal, { dur: 1.4, gain: 0.4, top: 700, dir: 1 }); k.play('boom', TL.reveal + 1.2, { gain: 1 }); }
  if (TL.count) { let last = -1; const k0 = CONTENT.counter; for (let t = TL.count[0]; t <= TL.count[1]; t += 1 / 60) { const v = Math.floor(20 * (counterAt(t) - (k0.from || 0)) / Math.max(1e-9, k0.to - (k0.from || 0))); if (v !== last && v > 0) { k.play('tick', t, { f: 2200 + v * 90, gain: 0.3, soft: true }); last = v; } } k.play('pop', TL.count[1], { f: 700, gain: 0.5 }); }
  if (TL.take) k.play('shimmer', TL.take + 0.5, { gain: 1 });
}
