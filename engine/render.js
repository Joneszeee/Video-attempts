#!/usr/bin/env node
// Renders a reel spec to a silent MP4 (plus events.json for sound effects),
// or to PNG stills for quick checks.
//   node engine/render.js spec.json out.mp4 [--fps 30] [--events events.json]
//   node engine/render.js spec.json stills_dir --stills 0.5,3,7.2
//   node engine/render.js resolved.json clip.mp4 --range 12,20   (one stretch only, for quick section previews)
//   node engine/render.js resolved.json - --pieces plan.json   (build.py: several of these share one list; each takes the next piece nobody has started)
//   node engine/render.js resolved.json draft.mp4 --fps 30 --scale 0.5   (fast draft: half the frames, half the size)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

function arg(name, def) {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : def;
}

// Real 3D without a graphics card: Mesa's llvmpipe (8 pixels at a time on this CPU) draws a frame in about half the time of the browser's own SwiftShader (4 at a time).
// llvmpipe needs an X display, so each render starts its own invisible one (Xvfb) and stops it at the end. No Xvfb or no Mesa: it falls back to SwiftShader.
// W3_GL=swiftshader forces the old one. Both draw the same picture (the crowd's random numbers are chosen so they round alike).
const SWIFT = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], MESA = ['--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'];
async function launch3d() {
  if (process.env.W3_GL !== 'swiftshader' && !arg('--pieces')) try {   // several jobs at once: SwiftShader does more frames per core (measured 0.22 s a frame against 0.28 s)
    const x = spawn('Xvfb', ['-displayfd', '3', '-screen', '0', '64x64x24', '-nolisten', 'tcp'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'] }); process.on('exit', () => x.kill());
    const d = await new Promise((ok, no) => { x.on('error', no); x.on('exit', () => no(new Error('Xvfb stopped'))); x.stdio[3].once('data', b => ok(String(b).trim())); setTimeout(() => no(new Error('Xvfb is slow')), 8000).unref(); });
    const b = await chromium.launch({ args: MESA, env: { ...process.env, DISPLAY: ':' + d, LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe', LP_NUM_THREADS: process.env.LP_NUM_THREADS || '4' } }), pg = await b.newPage();
    const r = await pg.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), e = g && g.getExtension('WEBGL_debug_renderer_info'); return e && g.getExtension('EXT_color_buffer_float') ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; }); await pg.close();
    if (/llvmpipe/.test(r)) { console.log('3D renderer: llvmpipe'); return b; } await b.close(); x.kill();
  } catch (e) { console.log('llvmpipe is not available:', e.message.slice(0, 120)); }
  console.log('3D renderer: SwiftShader'); return chromium.launch({ args: SWIFT });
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
  const browser = w3d ? await launch3d() : await chromium.launch({});
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => { console.error('page error:', e.message); process.exit(1); });
  await page.goto('file://' + path.join(__dirname, 'index.html'));
  if (w3d) { page.on('console', m => { if (m.type() === 'error') console.error('page:', m.text().slice(0, 1500)); }); await page.evaluate(([k, skip]) => { window.W3_SCALE = k; window.W3_SKIP = skip; }, [Number(arg('--w3scale', scale)), !!arg('--audit')]); }
  const info = await page.evaluate(s => window.loadSpec(s), spec);
  console.log(`duration ${info.duration.toFixed(2)}s, ${info.beats.length} beats`);
  info.beats.forEach((b, i) => console.log(`  beat ${i + 1}: ${b.start.toFixed(2)}s +${b.dur.toFixed(2)}s  ${b.headline || ''}`));

  const eventsPath = arg('--events');
  if (eventsPath) fs.writeFileSync(eventsPath, JSON.stringify({ duration: info.duration, events: info.events }, null, 1));

  const probe = arg('--probe');   // --probe f.json: only the timings and a fingerprint of each beat (for build.py's piece cache)
  if (probe) {
    const h = require('crypto'), eng = h.createHash('sha256'); for (const f of fs.readdirSync(__dirname, { recursive: true }).map(String).filter(f => /\.(js|html|css|woff2?|ttf|otf)$/.test(f)).sort()) eng.update(f).update(fs.readFileSync(path.join(__dirname, f)));
    const E = eng.digest('hex'), keys = (await page.evaluate(() => window.beatKeys())).map(k => h.createHash('sha256').update(E + k).digest('hex'));
    fs.writeFileSync(probe, JSON.stringify({ duration: info.duration, w3d, beats: info.beats.map((b, i) => ({ start: b.start, dur: b.dur, key: keys[i] })) })); await browser.close(); process.exit(0);
  }

  const auditEvery = arg('--audit');   // --audit 0.5: layout audit every 0.5 s, written as JSON to the out path
  if (auditEvery) {
    const step = Number(auditEvery), res = [];
    for (let t = 0; t < info.duration; t += step) res.push({ t: +t.toFixed(2), issues: await page.evaluate(t => window.audit(t), t) });
    fs.writeFileSync(out, JSON.stringify({ beats: info.beats, duration: info.duration, samples: res }));
    await browser.close(); process.exit(0);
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
    await browser.close(); process.exit(0);
  }

  const n = Math.round(info.duration * fps), t0 = Date.now(); let count = 0, t8 = t0;
  async function encode(f0, f1, file) {
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', scale !== 1 ? 'veryfast' : 'medium', '-crf', scale !== 1 ? '23' : '18', '-pix_fmt', 'yuv420p', '-r', String(fps), file], { stdio: ['pipe', 'inherit', 'inherit'] });
    const done = new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg exited ' + c)))));
    for (let f = f0; f < f1; f++) {
      const b64 = await page.evaluate(([t, sc]) => window.frame(t, 'jpeg', sc), [f / fps, scale]);
      if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      if (++count === 8) t8 = Date.now();
    }
    ff.stdin.end(); await done;
  }
  const plan = arg('--pieces');
  if (plan) for (const p of JSON.parse(fs.readFileSync(plan, 'utf8'))) {   // [{f0, f1, out}]: the first job to create the lock file takes the piece
    try { fs.closeSync(fs.openSync(p.out + '.lock', 'wx')); } catch (e) { if (e.code === 'EEXIST') continue; throw e; }
    const q = p.out.replace(/\.mp4$/, '.part.mp4'); await encode(p.f0, p.f1, q); fs.renameSync(q, p.out); console.log(`  frames ${p.f0}-${p.f1} of ${n}`);
  } else {
    const range = (arg('--range') || '').split(',').filter(Boolean).map(Number);   // --range a,b: render only that stretch (quick section previews)
    const frames = (arg('--frames') || '').split(',').filter(Boolean).map(Number);   // --frames f0,f1: exact frame span
    let f0 = range.length ? Math.round(range[0] * fps) : 0, f1 = range.length ? Math.min(n, Math.round(range[1] * fps)) : n;
    if (frames.length) { f0 = frames[0]; f1 = Math.min(n, frames[1]); }
    await encode(f0, f1, out);
  }
  console.log(`  rendered ${count} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s (${((Date.now() - t8) / Math.max(1, count - 8)).toFixed(0)} ms a frame after the first 8)`);
  await browser.close(); process.exit(0);
})();
