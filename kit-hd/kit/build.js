// Assembles the Parchment Map page: node build.js <content.json> <out.html>
// Without arguments it writes template.html (with a CONTENT_JSON placeholder) from src/.
const fs = require('fs'), path = require('path');
const S = (f) => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
function page(contentJson) {
  const c = JSON.parse(contentJson);
  return `<!doctype html>
<meta charset="utf-8">
<title>Parchment Map · ${c.title1 ? (c.title1 + ' ' + c.title2).replace(/</g, '') : 'template'}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="claude:viewport-fit-sides" content="cover">
<style>
${S('fonts.css')}
</style>
${S('css.html')}
<div class="wrap">
  <div class="top">
    <h1 class="name">Parchment <em>Map</em></h1>
    <p class="meta" id="meta">${c.D.toFixed(1)} s · 1080×1920 · drawn in code, sound synthesized</p>
  </div>
  <div class="stage"><canvas id="stage" width="720" height="1280" aria-label="Parchment Map animation"></canvas></div>
  <div class="bar">
    <button id="play" type="button">Play</button>
    <input id="scrub" type="range" min="0" max="${c.D}" step="0.01" value="0" aria-label="Scrub timeline">
    <span id="time">0.00 / ${c.D.toFixed(2)}</span>
    <button id="sound" type="button" aria-pressed="true">Sound on</button>
    <button id="loop" type="button" aria-pressed="true">Loop</button>
    <label class="btn" for="vofile">Load voiceover<input id="vofile" type="file" accept="audio/*"></label>
  </div>
  <p class="note" id="vonote">Load a voiceover to play it in sync. The effects switch to a lighter mix under narration.</p>
</div>
<script id="content" type="application/json">${contentJson.replace(/</g, '\\u003c')}</script>
<script id="land" type="application/json">${S('land.json')}</script>
<script>
const TEXDATA = { topo: 'data:image/png;base64,${fs.readFileSync(path.join(__dirname, '../tex/earth-topology.png')).toString('base64')}' };
${fs.readFileSync(path.join(__dirname, '../hd.js'), 'utf8')}
</script>
<script>
${S('lib.js').replace('const LA = CM.layer(W, H), LB = CM.layer(W, H);', 'const LA = hdLayer(W, H), LB = hdLayer(W, H);')}
${S('style.js')}
${S('player.js')}
(async () => {
  await TEXIMG.topo.decode();
  try { await Promise.all(["900 60px \\"Playfair Display\\"","italic 900 60px \\"Playfair Display\\"","700 30px \\"Playfair Display\\"","400 26px \\"Special Elite\\""].map((f) => document.fonts.load(f, 'AaZz09'))); await document.fonts.ready; } catch (e) {}
  const P = CONTENT.poster == null ? Math.min(DURATION, 6.6) : CONTENT.poster;
  window.__posterT = P; T = P; draw(); window.__ready = true;
  requestAnimationFrame((n) => { last = n; tick(n); });
})();
</script>
`;
}
const [, , inp, outp] = process.argv;
if (inp) fs.writeFileSync(outp, page(fs.readFileSync(inp, 'utf8')));
module.exports = { page };
