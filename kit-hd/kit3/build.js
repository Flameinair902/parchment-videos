// Builds a Reel page: node build.js <style> <content.vo.json> <out.html>
// style: cosmic | exploded | lowpoly | data
const fs = require('fs'), path = require('path');
const K = __dirname, R = (p) => fs.readFileSync(path.join(K, p), 'utf8');
const META = {
  cosmic: { shell: 'cosmic', three: true, fonts: ['700 60px "Space Grotesk"', '500 30px "Space Grotesk"', '500 22px "JetBrains Mono"', '700 22px "JetBrains Mono"'] },
  exploded: { shell: 'exploded', three: true, fonts: ['700 60px "Space Grotesk"', '500 30px "Space Grotesk"', '500 22px "JetBrains Mono"', '700 22px "JetBrains Mono"'] },
  lowpoly: { shell: 'lowpoly', three: true, fonts: ['900 60px "Playfair Display"', 'italic 900 60px "Playfair Display"', '700 30px "Playfair Display"', '500 22px "JetBrains Mono"', '700 22px "JetBrains Mono"'] },
  data: { shell: 'cosmic', three: false, fonts: ['800 60px "Archivo"', '700 30px "Archivo"', '500 30px "IBM Plex Mono"', '600 30px "IBM Plex Mono"'] },
};
function texScript(style) {
  if (style !== 'cosmic') return '';
  return `const TEXDATA = { earth: 'data:image/jpeg;base64,${fs.readFileSync(path.join(K, '../tex/earth-blue-marble.jpg')).toString('base64')}', water: 'data:image/png;base64,${fs.readFileSync(path.join(K, '../tex/earth-water.png')).toString('base64')}' };`;
}
function page(style, content) {
  const m = META[style]; if (!m) throw new Error('unknown style ' + style);
  let h = R(`ref/${m.shell}.html`);
  const sub = (re, f, label) => { const before = h; h = h.replace(re, f); if (h === before) throw new Error('build: could not patch ' + label); };
  sub(/<title>[^<]*<\/title>/, () => `<title>${String(content.title || style).replace(/[<&]/g, '')}</title>`, 'title');
  h = h.replace(/<link rel="preconnect"[^>]*>\n?/g, '');
  sub(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>/, () => `<style>\n${R('fonts.css')}</style>`, 'fonts');
  const three = m.three ? fs.readFileSync(require.resolve('three/build/three.min.js'), 'utf8') : '';
  sub(/<script src="https:\/\/cdnjs[^>]*><\/script>/, () => (m.three ? `<script>${three}</script>` : ''), 'three');
  const a0 = h.lastIndexOf('// =====', h.indexOf('// STYLE: ')), a1 = h.indexOf('// =================================== PLAYER');
  if (a0 < 0 || a1 < 0) throw new Error('build: style markers not found');
  const json = JSON.stringify(content).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
  const HDJS = R('../hd.js'), TEX = texScript(style);
  const inject = `const CONTENT = ${json};\n${R(`styles/${style}.tl.js`)}\n${R(`styles/${style}.js`)}\n${R('common.js')}\n`;
  h = h.slice(0, a0) + inject + h.slice(a1);
  // full-HD helpers must exist before the shell script creates its layers and renderers
  sub(/<script>(?=(?:(?!<\/script>)[\s\S])*?const LA = CM\.layer)/, () => `<script>\n${TEX}\n${HDJS}</script>\n<script>`, 'hd');
  sub('const LA = CM.layer(W, H), LB = CM.layer(W, H);', () => 'const LA = hdLayer(W, H), LB = hdLayer(W, H);', 'layers');
  sub('r.setPixelRatio(1); r.setSize(W, H, false);', () => 'r.setPixelRatio(HD); r.setSize(W, H, false); r.domElement.__hd = true;', 'gl size');
  sub('const DURATION = TL.D;', () => 'const DURATION = REAL_D;', 'duration');
  sub(/await Promise\.all\(\[[^\]]*\]\.map/, () => `window.__fontChecks = ${JSON.stringify(m.fonts)}; await Promise.all(Object.values(TEXIMG).map((i) => i.decode())); await Promise.all(${JSON.stringify(m.fonts)}.map`, 'font loads');
  sub(/window\.__posterT = [\d.]+; T = [\d.]+;/, () => 'window.__posterT = POSTER_REAL; T = POSTER_REAL; ui.scrub.max = DURATION;', 'poster');
  return h;
}
const [, , style, inp, outp] = process.argv;
if (style && inp) fs.writeFileSync(outp, page(style, JSON.parse(fs.readFileSync(inp, 'utf8'))));
module.exports = { page, META };
