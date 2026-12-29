// Renders a Reel page to MP4: node render.js <page.html> <out.mp4> [poster.jpg] [voiceover.wav]
// Frames: window.seek(i / 30), the canvas captured as JPEG and piped to ffmpeg. Effects: SFX.render(...).
// With a voiceover the effects duck under the voice and the mix is loudness-normalised to -14 LUFS.
const puppeteer = require('puppeteer-core'), { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const CHROME = process.env.CHROME || ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
(async () => {
  const [, , inp, out, poster, vo] = process.argv, FPS = 30;
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const page = await browser.newPage(); let errs = 0;
  page.on('pageerror', (e) => { errs++; console.error('PAGE ERROR', e.message); });
  page.on('console', (m) => { if (m.type() === 'error') console.error('CONSOLE', m.text()); });
  await page.setViewport({ width: 900, height: 1500 });
  await page.goto('file://' + path.resolve(inp)); await page.waitForFunction('window.__ready === true', { timeout: 120000 });
  const fontsOk = await page.evaluate(() => (window.__fontChecks || []).every((f) => document.fonts.check(f)));
  if (!fontsOk) throw new Error('fonts did not load');
  const D = await page.evaluate(() => window.DURATION), N = Math.round(D * FPS), wav = out + '.f32';
  const b64 = await page.evaluate(async (D, VO) => { const r = await SFX.render(window.scoreSound, D, 48000, { voiceover: VO }); const u = new Uint8Array(r.inter.buffer); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }, D, !!vo);
  fs.writeFileSync(wav, Buffer.from(b64, 'base64'));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', wav, ...(vo ? ['-i', vo] : []),
    '-filter_complex', vo ? '[2:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit[v1][v2];[1:a][v1]sidechaincompress=threshold=0.04:ratio=5:attack=15:release=350[sd];[sd][v2]amix=inputs=2:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]' : '[1:a]loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000[a]',
    '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-maxrate', '7M', '-bufsize', '14M', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  let slow = 0, maxMs = 0;
  for (let i = 0; i < N; i++) {
    const r = await page.evaluate((t) => { const a = performance.now(); window.seek(t); const ms = performance.now() - a; return [document.getElementById('stage').toDataURL('image/jpeg', 0.95), ms]; }, i / FPS);
    if (r[1] > 50) slow++; maxMs = Math.max(maxMs, r[1]);
    if (!ff.stdin.write(Buffer.from(r[0].split(',')[1], 'base64'))) await new Promise((res) => ff.stdin.once('drain', res));
  }
  ff.stdin.end(); await new Promise((res, rej) => ff.on('close', (c) => (c ? rej(new Error('ffmpeg ' + c)) : res())));
  if (poster) { const p = await page.evaluate(() => { window.__poster = true; window.seek(window.__posterT); window.__poster = false; return document.getElementById('stage').toDataURL('image/jpeg', 0.92); }); fs.writeFileSync(poster, Buffer.from(p.split(',')[1], 'base64')); }
  fs.unlinkSync(wav); await browser.close();
  console.log(JSON.stringify({ out, seconds: D, frames: N, slowFrames: slow, maxFrameMs: Math.round(maxMs), pageErrors: errs }));
})().catch((e) => { console.error(e); process.exit(1); });
