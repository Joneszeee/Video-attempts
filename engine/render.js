#!/usr/bin/env node
// Renders a reel spec to a silent MP4 (plus events.json for sound effects),
// or to PNG stills for quick checks.
//   node engine/render.js spec.json out.mp4 [--fps 30] [--events events.json]
//   node engine/render.js spec.json stills_dir --stills 0.5,3,7.2
//   node engine/render.js resolved.json clip.mp4 --range 12,20   (one stretch only, for quick section previews)
//   node engine/render.js resolved.json draft.mp4 --fps 30 --scale 0.5   (fast draft: half the frames, half the size)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

function arg(name, def) {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : def;
}

(async () => {
  const [specPath, out] = process.argv.slice(2);
  if (!specPath || !out) {
    console.error('usage: render.js spec.json out.mp4|stills_dir [--fps 30] [--events f.json] [--stills t1,t2]');
    process.exit(1);
  }
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const fps = Number(arg('--fps', spec.fps || 60));
  const scale = Number(arg('--scale', 1));   // --scale 0.5: half-size draft frames
  const w3d = spec.beats.some(b => b.scene && b.scene.type === 'world3d');   // real 3D scenes need WebGL (software-rendered here, so no GPU is needed)
  const browser = await chromium.launch(w3d ? { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {});
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => { console.error('page error:', e.message); process.exit(1); });
  await page.goto('file://' + path.join(__dirname, 'index.html'));
  if (w3d) { page.on('console', m => { if (m.type() === 'error') console.error('page:', m.text().slice(0, 1500)); }); await page.evaluate(([k, skip]) => { window.W3_SCALE = k; window.W3_SKIP = skip; }, [Number(arg('--w3scale', scale)), !!arg('--audit')]); }
  const info = await page.evaluate(s => window.loadSpec(s), spec);
  console.log(`duration ${info.duration.toFixed(2)}s, ${info.beats.length} beats`);
  info.beats.forEach((b, i) => console.log(`  beat ${i + 1}: ${b.start.toFixed(2)}s +${b.dur.toFixed(2)}s  ${b.headline || ''}`));

  const eventsPath = arg('--events');
  if (eventsPath) fs.writeFileSync(eventsPath, JSON.stringify({ duration: info.duration, events: info.events }, null, 1));

  const auditEvery = arg('--audit');   // --audit 0.5: layout audit every 0.5 s, written as JSON to the out path
  if (auditEvery) {
    const step = Number(auditEvery), res = [];
    for (let t = 0; t < info.duration; t += step) res.push({ t: +t.toFixed(2), issues: await page.evaluate(t => window.audit(t), t) });
    fs.writeFileSync(out, JSON.stringify({ beats: info.beats, duration: info.duration, samples: res }));
    await browser.close();
    return;
  }

  const stills = arg('--stills');
  if (stills) {
    fs.mkdirSync(out, { recursive: true });
    for (const t of stills.split(',').map(Number)) {
      const b64 = await page.evaluate(t => window.frame(t, 'png'), t);
      const f = path.join(out, `t${t.toFixed(2)}.png`);
      fs.writeFileSync(f, Buffer.from(b64, 'base64'));
      console.log(f);
    }
    await browser.close();
    return;
  }

  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', scale !== 1 ? 'veryfast' : 'medium', '-crf', scale !== 1 ? '23' : '18', '-pix_fmt', 'yuv420p', '-r', String(fps), out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg exited ' + c)))));
  const n = Math.round(info.duration * fps);
  const t0 = Date.now();
  const range = (arg('--range') || '').split(',').filter(Boolean).map(Number);   // --range a,b: render only that stretch (quick section previews)
  const frames = (arg('--frames') || '').split(',').filter(Boolean).map(Number);   // --frames f0,f1: exact frame span (build.py splits a render into parallel chunks)
  let f0 = range.length ? Math.round(range[0] * fps) : 0, f1 = range.length ? Math.min(n, Math.round(range[1] * fps)) : n;
  if (frames.length) { f0 = frames[0]; f1 = Math.min(n, frames[1]); }
  for (let f = f0; f < f1; f++) {
    const b64 = await page.evaluate(([t, sc]) => window.frame(t, 'jpeg', sc), [f / fps, scale]);
    if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (f % (fps * 5) === 0) process.stdout.write(`\r  frame ${f}/${n}`);
  }
  ff.stdin.end();
  await done;
  console.log(`\r  rendered ${n} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s -> ${out}`);
  await browser.close();
})();
