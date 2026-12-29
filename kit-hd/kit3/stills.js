// Quick stills without rendering video: node stills.js <page.html> <out.jpg> <t1> <t2> ... (real seconds; "p" = poster)
const puppeteer = require('puppeteer-core'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  const [, , inp, out, ...ts] = process.argv;
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.error('PAGE ERROR', e.message));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.error('CONSOLE', m.text().slice(0, 600)); });
  await p.goto('file://' + path.resolve(inp)); await p.waitForFunction('window.__ready === true', { timeout: 120000 });
  const tmp = fs.mkdtempSync('/tmp/st'), files = [];
  for (const [i, t] of ts.entries()) { const d = await p.evaluate((t) => { if (t === 'p') { window.__poster = true; window.seek(window.__posterT); window.__poster = false; } else window.seek(+t); return document.getElementById('stage').toDataURL('image/jpeg', 0.9); }, t); const f = `${tmp}/${i}.jpg`; fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64')); files.push(f); }
  await b.close();
  if (files.length === 1) execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', files[0], '-vf', 'scale=360:-1', out]);
  else execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...files.flatMap((f) => ['-i', f]), '-filter_complex', files.map((_, i) => `[${i}]scale=360:-1[s${i}]`).join(';') + ';' + files.map((_, i) => `[s${i}]`).join('') + `hstack=inputs=${files.length}`, out]);
})().catch((e) => { console.error(e); process.exit(1); });
