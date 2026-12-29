// Full-HD layer: styles keep drawing in 720x1280 units, the pixels are 1080x1920.
const HD = 1.5;
(() => {
  const P = CanvasRenderingContext2D.prototype, st = P.setTransform, di = P.drawImage;
  P.setTransform = function (a, b, c, d, e, f) { if (this.canvas.__hd && typeof a === 'number') return st.call(this, a * HD, b * HD, c * HD, d * HD, e * HD, f * HD); return st.apply(this, arguments); };
  P.drawImage = function (img, x, y) { if (arguments.length === 3 && img && img.__hd) return di.call(this, img, x, y, img.width / HD, img.height / HD); return di.apply(this, arguments); };
})();
function hdCanvas(c, w, h) { c.width = w * HD; c.height = h * HD; c.__hd = true; c.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); return c; }
const hdLayer = (w, h) => hdCanvas(document.createElement('canvas'), w, h);
hdCanvas(document.getElementById('stage'), 720, 1280);
// soft glow around the bright parts of the picture drawn so far (call before the text overlay)
const BLOOM_A = document.createElement('canvas'), BLOOM_B = document.createElement('canvas');
BLOOM_A.width = BLOOM_B.width = 270; BLOOM_A.height = BLOOM_B.height = 480;
function bloom(ctx, strength = 0.5, threshold = 0.6) {
  const a = BLOOM_A.getContext('2d'), b = BLOOM_B.getContext('2d');
  a.clearRect(0, 0, 270, 480); a.filter = `brightness(${(0.5 / threshold).toFixed(3)}) contrast(3)`; a.drawImage(ctx.canvas, 0, 0, 270, 480); a.filter = 'none';
  b.clearRect(0, 0, 270, 480); b.filter = 'blur(7px)'; b.drawImage(BLOOM_A, 0, 0); b.filter = 'none';
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = strength; ctx.drawImage(BLOOM_B, 0, 0, 720, 1280); ctx.restore();
}
const TEXIMG = {};
if (typeof TEXDATA !== 'undefined') for (const k of Object.keys(TEXDATA)) { TEXIMG[k] = new Image(); TEXIMG[k].src = TEXDATA[k]; }
