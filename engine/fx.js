'use strict';
// New visuals (Dec 2026): glass-shatter and dive-into-a-TV transitions, and the plinko, route, heatcal and odometer cards.
// Loaded after engine.js (index.html); uses its globals (ctx, cv, W, H, CARDS, S, pr, ease, eOut, eBack, rng, rrect, font, ...).

// ---------- shared ----------
function fxCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function withCtx(c2, fn) { const keep = ctx, list = S.auditList; ctx = c2; S.auditList = null; try { fn(); } finally { ctx = keep; S.auditList = list; } }
const eIn = t => t * t * t;
function pill(text, x, y, fs, bg, fg, align) {   // a rounded label; align: 'center' | 'left'
  font(800, fs, 'Inter', '1px'); const tw = ctx.measureText(text).width + fs * 1.1, h = fs * 1.6, x0 = align === 'left' ? x : align === 'right' ? x - tw : x - tw / 2;
  ctx.fillStyle = bg; rrect(x0, y - h / 2, tw, h, h / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x0 + tw / 2, y + fs * 0.04);
  return tw;
}

// ---------- glass-shatter transition ----------
// Beat "transition": "shatter" (+ "shatterPoint": [x, y], default the centre). The last picture of the previous beat cracks from the
// impact point like a pane of glass, then breaks into shards that fly out and fall away, revealing the new scene underneath.
const SHATTER_DUR = 1.15;
function shatterPrep(i) {   // render the previous beat's last frame once, and keep it (its cards and headline don't fade before a shatter or a sweep: `hold` in engine.js)
  const b = S.beats[i];
  if (b._oldFrame) return b._oldFrame;
  const p = S.beats[i - 1]; if (!p) return null;
  const t = Math.max(p.start, b.start - 0.02), list = S.auditList;
  S.auditList = null; renderAt(t); S.auditList = list;
  const oc = fxCanvas(W, H); oc.getContext('2d').drawImage(cv, 0, 0);
  b._oldFrame = oc;
  return oc;
}
function shatterShards(b) {
  if (b._shards) return b._shards;
  const P = b.shatterPoint || [W * 0.5, H * 0.47], R = rng(b.shatterSeed || 17), nA = 15, radii = [0, 70, 190, 360, 600, 950, 1450, 2300];
  const A = []; let a = R() * 0.4;
  for (let j = 0; j < nA; j++) { A.push(a); a += (Math.PI * 2 / nA) * (0.6 + R() * 0.8); }
  const sc = Math.PI * 2 / a; for (let j = 0; j < nA; j++) A[j] *= sc;
  const V = radii.map((r, k) => A.map(an => { const rr = r * (k ? 0.85 + R() * 0.3 : 0), aa = an + (k ? (R() - 0.5) * 0.18 : 0); return [P[0] + Math.cos(aa) * rr, P[1] + Math.sin(aa) * rr]; }));
  const shards = [];
  for (let k = 0; k < radii.length - 1; k++) for (let j = 0; j < nA; j++) {
    const j2 = (j + 1) % nA, poly = k === 0 ? [V[0][0], V[1][j], V[1][j2]] : [V[k][j], V[k + 1][j], V[k + 1][j2], V[k][j2]];
    const cxp = poly.reduce((s, q) => s + q[0], 0) / poly.length, cyp = poly.reduce((s, q) => s + q[1], 0) / poly.length;
    const dx = cxp - P[0], dy = cyp - P[1], d = Math.hypot(dx, dy) || 1;
    shards.push({ poly, c: [cxp, cyp], d, vx: dx / d * (260 + R() * 520) * (k < 2 ? 1.6 : 1), vy: dy / d * (200 + R() * 380) - 260 - R() * 300,
      w: (R() - 0.5) * 7, delay: 0.16 + d / 2300 * 0.2 + R() * 0.07, s: 0.1 + R() * 0.25 });
  }
  b._shards = { P, shards, A, radii, V };
  return b._shards;
}
function shatterFX(b, lt) {
  if (lt >= SHATTER_DUR || !b._oldFrame) return;
  const img = b._oldFrame, G = shatterShards(b), P = G.P;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
  for (const s of G.shards) {
    const u = Math.max(0, lt - s.delay);
    if (u > 0 && s.c[1] + s.vy * u + 2600 * u * u > H + 600) continue;
    const ox = s.vx * u, oy = s.vy * u + 2600 * u * u, rot = s.w * u, z = 1 + s.s * u * 2;
    ctx.save();
    ctx.translate(s.c[0] + ox, s.c[1] + oy); ctx.rotate(rot); ctx.scale(z, z); ctx.translate(-s.c[0], -s.c[1]);
    ctx.beginPath(); ctx.moveTo(s.poly[0][0], s.poly[0][1]); for (const q of s.poly.slice(1)) ctx.lineTo(q[0], q[1]); ctx.closePath();
    ctx.save(); ctx.clip(); ctx.drawImage(img, 0, 0);
    if (u > 0) { ctx.fillStyle = `rgba(200,225,255,${Math.min(0.22, u * 0.6)})`; ctx.fillRect(s.c[0] - 900, s.c[1] - 900, 1800, 1800); }   // glass sheen as it tilts
    ctx.restore();
    ctx.strokeStyle = `rgba(255,255,255,${u > 0 ? 0.85 : 0.55})`; ctx.lineWidth = u > 0 ? 3 : 2; ctx.stroke();
    ctx.restore();
  }
  // the cracks race out from the impact before the pane breaks
  const ck = eOut(pr(lt, 0, 0.16)), rmax = 2300 * ck, fade = 1 - pr(lt, 0.2, 0.25);
  if (fade > 0) {
    ctx.save(); ctx.strokeStyle = `rgba(255,255,255,${0.9 * fade})`; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 6; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let j = 0; j < G.A.length; j++) { ctx.beginPath(); ctx.moveTo(P[0], P[1]); for (let k = 1; k < G.V.length; k++) { if (G.radii[k] * 0.85 > rmax) break; ctx.lineTo(G.V[k][j][0], G.V[k][j][1]); } ctx.stroke(); }
    for (let k = 1; k < G.V.length; k++) { if (G.radii[k] > rmax) break; ctx.beginPath(); for (let j = 0; j <= G.A.length; j++) { const q = G.V[k][j % G.A.length]; j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.stroke(); }
    ctx.restore();
  }
  const fl = 1 - pr(lt, 0, 0.12);   // impact flash
  if (fl > 0) { const g = ctx.createRadialGradient(P[0], P[1], 0, P[0], P[1], 520); g.addColorStop(0, `rgba(255,255,255,${0.9 * fl})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}

// Beat "crackAt": "phrase" (+ crackLag): the picture cracks from the next beat's shatterPoint on the word (a few cracks race out and stay), so the
// shatter into the next beat (transition "shatter", or "shatter": true next to another transition) breaks a pane that is already cracked.
function crackFX(b, i, u) {
  const nb = S.beats[i + 1] || b;   // no next beat (a thumbnail): crack along this beat's own shatterPoint
  const G = shatterShards(nb), P = G.P, rmax = 120 + 520 * eOut(pr(u, 0, 0.35)) + 40 * u;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let j = 0; j < G.A.length; j++) {   // radial cracks, every other one shorter
    const lim = rmax * (j % 2 ? 0.55 : 1); ctx.lineWidth = j % 2 ? 2 : 3; ctx.beginPath(); ctx.moveTo(P[0], P[1]); let last = P;
    for (let k = 1; k < G.V.length; k++) { const q = G.V[k][j], d = Math.hypot(q[0] - P[0], q[1] - P[1]);
      if (d > lim) { const f = (lim - Math.hypot(last[0] - P[0], last[1] - P[1])) / Math.max(1, d - Math.hypot(last[0] - P[0], last[1] - P[1])); ctx.lineTo(last[0] + (q[0] - last[0]) * clamp(f, 0, 1), last[1] + (q[1] - last[1]) * clamp(f, 0, 1)); break; }
      ctx.lineTo(q[0], q[1]); last = q; }
    ctx.stroke();
  }
  ctx.lineWidth = 2;   // the first ring of the web
  for (let k = 1; k < 3; k++) { if (G.radii[k] > rmax * 0.8) break; ctx.beginPath(); for (let j = 0; j <= G.A.length; j++) { const q = G.V[k][j % G.A.length]; j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); } ctx.stroke(); }
  const fl = 1 - pr(u, 0, 0.14);
  if (fl > 0) { const g = ctx.createRadialGradient(P[0], P[1], 0, P[0], P[1], 300); g.addColorStop(0, `rgba(255,255,255,${0.8 * fl})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
}

// ---------- dive-into-a-TV transition ----------
// Beat "transition": "tv", "tv": {diveAt|diveT (default near the end), dur (1.0), show: "talk" (a drawn TV interview) | "scene" (the beat's own scene),
// player (look of the guest, drawn chest-up), chyron (name strip), sub (second line), bug (channel tag, top corner), studio: [c1, c2] (backdrop)}.
// The frame is a dark living room with a TV; two viewers' heads in the foreground. On the word the camera flies through the screen
// into the beat's scene, which fills the frame when the dive ends.
const TV = { cx: 540, cy: 900, w: 880, h: 495 };
let tvRoomC = null, tvShowC = null, tvSceneC = null;
function tvTalk(c, lt) {   // the drawn interview on the screen (landscape 880x495)
  if (!tvShowC) tvShowC = fxCanvas(TV.w, TV.h);
  const x = tvShowC.getContext('2d');
  withCtx(x, () => {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    const st = c.studio || ['#1b2a6b', '#0a0f2a'], g = ctx.createLinearGradient(0, 0, TV.w, TV.h);
    g.addColorStop(0, st[0]); g.addColorStop(1, st[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, TV.w, TV.h);
    const R = rng(9);
    for (let i = 0; i < 22; i++) { const bx = (R() * TV.w + lt * (8 + R() * 14)) % TV.w, by = R() * TV.h * 0.7, br = 14 + R() * 40;
      const bg = ctx.createRadialGradient(bx, by, 0, bx, by, br); bg.addColorStop(0, `rgba(255,${180 + R() * 60 | 0},120,${0.25 + R() * 0.2})`); bg.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 6; i++) ctx.fillRect(60 + i * 140, 0, 3, TV.h * 0.75);   // studio light strips
    const p = Object.assign({ front: true }, c.player || {}), u = 1050, sway = Math.sin(lt * 1.3) * 4;
    drawPlayer(TV.w * 0.62 + sway, 150 + u * 0.91, u, p, lt, 0, 1);   // chest-up: the feet are far below the screen
    ctx.fillStyle = '#0c0f19'; ctx.beginPath(); ctx.moveTo(0, TV.h * 0.86); ctx.lineTo(TV.w, TV.h * 0.8); ctx.lineTo(TV.w, TV.h); ctx.lineTo(0, TV.h); ctx.closePath(); ctx.fill();   // desk
    ctx.strokeStyle = 'rgba(160,190,255,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, TV.h * 0.86); ctx.lineTo(TV.w, TV.h * 0.8); ctx.stroke();
    if (c.chyron) {   // lower third
      const y0 = TV.h * 0.7; font(900, 40, 'Inter', '1px'); const tw = Math.max(ctx.measureText(c.chyron).width + 60, 360);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(36, y0, tw, 58); ctx.fillStyle = S.accent; ctx.fillRect(36, y0, 10, 58);
      ctx.fillStyle = '#0d1016'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(c.chyron, 62, y0 + 31);
      if (c.sub) { font(700, 24, 'Inter', '1px'); const sw = ctx.measureText(c.sub).width + 44; ctx.fillStyle = '#d6283b'; ctx.fillRect(36, y0 + 58, sw, 40); ctx.fillStyle = '#fff'; ctx.fillText(c.sub, 58, y0 + 79); }
    }
    if (c.bug) { font(800, 24, 'Inter', '2px'); const bw = ctx.measureText(c.bug).width + 30; ctx.fillStyle = 'rgba(0,0,0,0.45)'; rrect(TV.w - bw - 26, 22, bw, 40, 8); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(c.bug, TV.w - bw / 2 - 26, 43); }
  });
  return tvShowC;
}
function tvRoom(lt) {   // living room around the TV, drawn in room coordinates (the frame at zoom 1)
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1a2230'); g.addColorStop(0.62, '#121821'); g.addColorStop(1, '#0a0d12');
  ctx.fillStyle = g; ctx.fillRect(-W, -H, W * 3, H * 3);
  ctx.fillStyle = 'rgba(255,255,255,0.025)'; for (let x = -W; x < W * 2; x += 54) ctx.fillRect(x, -H, 18, H * 2.4);   // wallpaper stripes
  const lamp = ctx.createRadialGradient(130, 640, 0, 130, 640, 520); lamp.addColorStop(0, 'rgba(255,190,110,0.34)'); lamp.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = lamp; ctx.fillRect(-W, -H, W * 3, H * 3);
  ctx.fillStyle = '#2a2018'; ctx.fillRect(118, 700, 22, 560); ctx.fillStyle = '#e8c48a'; ctx.beginPath(); ctx.moveTo(70, 700); ctx.lineTo(190, 700); ctx.lineTo(165, 610); ctx.lineTo(95, 610); ctx.closePath(); ctx.fill();   // lamp
  const glow = ctx.createRadialGradient(TV.cx, TV.cy, TV.w * 0.3, TV.cx, TV.cy, TV.w * 1.05), fl = 0.16 + 0.03 * Math.sin(lt * 13) + 0.02 * Math.sin(lt * 31);
  glow.addColorStop(0, `rgba(120,170,255,${fl})`); glow.addColorStop(1, 'rgba(120,170,255,0)'); ctx.fillStyle = glow; ctx.fillRect(-W, -H, W * 3, H * 3);
  ctx.fillStyle = '#3a2a1e'; rrect(90, 1210, 900, 120, 10); ctx.fill(); ctx.fillStyle = '#2c2017'; ctx.fillRect(90, 1300, 900, 30);   // sideboard
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(110, 1235, 420, 4); ctx.fillRect(550, 1235, 420, 4);
  const fg = ctx.createLinearGradient(0, 1330, 0, H); fg.addColorStop(0, '#20170f'); fg.addColorStop(1, '#0d0906'); ctx.fillStyle = fg; ctx.fillRect(-W, 1330, W * 3, H * 2);   // floor
  ctx.fillStyle = '#0f1a12'; const R = rng(4);   // plant
  for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.2, L = 160 + R() * 140; ctx.save(); ctx.translate(950, 1210); ctx.rotate(a + Math.sin(lt * 0.8 + i) * 0.03);
    ctx.beginPath(); ctx.ellipse(L / 2, 0, L / 2, 22, 0, 0, 7); ctx.fill(); ctx.restore(); }
  ctx.fillStyle = '#3d2a1d'; rrect(905, 1150, 90, 70, 10); ctx.fill();
  // the TV: bezel, stand and the screen's own shadow
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 50; ctx.fillStyle = '#07080b'; rrect(TV.cx - TV.w / 2 - 20, TV.cy - TV.h / 2 - 20, TV.w + 40, TV.h + 40, 14); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#111318'; ctx.fillRect(TV.cx - 70, TV.cy + TV.h / 2 + 20, 140, 58);
}
function tvViewers(lt) {   // silhouettes in the foreground, rim-lit by the screen
  ctx.save();
  ctx.fillStyle = '#05070a'; rrect(-60, 1640, W + 120, 400, 80); ctx.fill();   // sofa back
  for (const [x, y, r, ph] of [[300, 1560, 92, 0], [760, 1585, 98, 1.7]]) {
    const bob = Math.sin(lt * 1.1 + ph) * 3;
    ctx.fillStyle = '#05070a'; ctx.beginPath(); ctx.ellipse(x, y + 150 + bob, r * 1.9, r * 1.1, 0, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + bob, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(120,170,255,0.35)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y + bob, r - 2, Math.PI * 1.15, Math.PI * 1.75); ctx.stroke();
  }
  ctx.restore();
}
function tvFX(b, lt) {
  const c = b.tv || {}, d = c.dur || 1.0, t0 = c.diveT != null ? c.diveT : Math.max(0.4, b.dur - d - 0.2);
  if (lt >= t0 + d) return;
  if (!tvSceneC) tvSceneC = fxCanvas(W, H);
  const sx = tvSceneC.getContext('2d'); sx.clearRect(0, 0, W, H); sx.drawImage(cv, 0, 0);   // the beat's scene, rendered underneath
  const k = pr(lt, t0, d), kk = eIn(k) * 0.85 + ease(k) * 0.15;
  const zEnd = Math.max(H / TV.h, W / TV.w) * 1.002, z0 = 1 + 0.13 * ease(Math.min(lt, t0) / Math.max(0.5, t0)), z = lerp(z0, zEnd, kk), cyz = lerp(TV.cy, H / 2, kk);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.translate(W / 2, cyz); ctx.scale(z, z); ctx.translate(-TV.cx, -TV.cy);
  tvRoom(lt);
  ctx.save(); ctx.beginPath(); ctx.rect(TV.cx - TV.w / 2, TV.cy - TV.h / 2, TV.w, TV.h); ctx.clip();
  ctx.fillStyle = '#000'; ctx.fillRect(TV.cx - TV.w / 2, TV.cy - TV.h / 2, TV.w, TV.h);
  const sceneA = c.show === 'scene' ? 1 : pr(k, 0.12, 0.45);
  if (S.auditList && sceneA < 0.5) S.auditList.length = 0;   // the scene's labels are hidden behind the room: don't audit them
  if (sceneA < 1) ctx.drawImage(tvTalk(c, lt), TV.cx - TV.w / 2, TV.cy - TV.h / 2, TV.w, TV.h);
  if (sceneA > 0) { const ss = lerp(TV.w / W, 1 / zEnd, kk), dw = W * ss, dh = H * ss; ctx.globalAlpha = sceneA; ctx.drawImage(tvSceneC, TV.cx - dw / 2, TV.cy - dh / 2, dw, dh); ctx.globalAlpha = 1; }
  const sh = ctx.createLinearGradient(TV.cx - TV.w / 2, TV.cy - TV.h / 2, TV.cx + TV.w / 2, TV.cy + TV.h / 2);   // glass reflection
  sh.addColorStop(0, 'rgba(255,255,255,0.08)'); sh.addColorStop(0.45, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,0.03)');
  ctx.fillStyle = sh; ctx.fillRect(TV.cx - TV.w / 2, TV.cy - TV.h / 2, TV.w, TV.h);
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = TV.cy - TV.h / 2; y < TV.cy + TV.h / 2; y += 4) ctx.fillRect(TV.cx - TV.w / 2, y, TV.w, 1.2);   // scanlines
  ctx.restore();
  tvViewers(lt);
  ctx.restore();
  if (k > 0) {   // speed streaks and a flash as we go through the glass
    const a = Math.sin(k * Math.PI), R = rng(12); ctx.save(); ctx.lineCap = 'round';
    for (let i = 0; i < 60; i++) { const an = R() * 6.28, r0 = 300 + ((R() + k * 2) % 1) * 900, L = 100 + R() * 300;
      ctx.strokeStyle = `rgba(255,255,255,${0.3 * a})`; ctx.lineWidth = 2 + R() * 3; ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(an) * r0, H / 2 + Math.sin(an) * r0); ctx.lineTo(W / 2 + Math.cos(an) * (r0 + L), H / 2 + Math.sin(an) * (r0 + L)); ctx.stroke(); }
    const fl = Math.max(0, 1 - Math.abs(k - 0.88) / 0.12);
    if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${0.45 * fl})`; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }
}

// ---------- plinko: thousands of simulated seasons as balls through a peg board ----------
// {type: "plinko", dist: {pos: percent}, positions: [lo, hi] (bins; anything above lo lands in the first bin), n (balls, default 100), each ("1 ball = 100 seasons"),
//  startT|startAt, dur (release window, default 3.2), step (s per peg row, 0.06), zone: {from, to, label, color} (e.g. relegation), count: {label} (live % in the zone),
//  stamp: {text, sub, color} + stampT|stampAt, firstLabel ("TOP 10"), title, w, h, ballColor, seed}
function plinkoPlan(c) {
  if (c._plan) return c._plan;
  const [lo, hi] = c.positions || [1, 20], nb = hi - lo + 1, n = c.n || 100, R = rng(c.seed || 11);
  const pct = new Array(nb).fill(0);
  for (const [k, v] of Object.entries(c.dist || {})) { const i = clamp(+k - lo, 0, nb - 1); pct[i] += +v; }
  const tot = pct.reduce((a, b) => a + b, 0) || 1, raw = pct.map(p => p / tot * n), cnt = raw.map(Math.floor);
  let left = n - cnt.reduce((a, b) => a + b, 0);
  raw.map((r, i) => [r - Math.floor(r), i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => cnt[i]++);
  const bins = []; cnt.forEach((m, i) => { for (let j = 0; j < m; j++) bins.push(i); });
  for (let i = bins.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [bins[i], bins[j]] = [bins[j], bins[i]]; }   // random release order
  const rows = nb - 1, order = new Array(nb).fill(0);
  const balls = bins.map((bin, i) => {
    const moves = Array.from({ length: rows }, (_, r) => r < bin ? 1 : 0);
    for (let r = moves.length - 1; r > 0; r--) { const j = Math.floor(R() * (r + 1)); [moves[r], moves[j]] = [moves[j], moves[r]]; }
    return { bin, moves, slot: order[bin]++, rel: i / n * (c.dur || 3.2) + R() * 0.04 };
  });
  c._plan = { lo, hi, nb, n, cnt, balls, rows };
  return c._plan;
}
CARDS.plinko = function (c, ct, cx, cy) {
  const P = plinkoPlan(c), w = c.w || 940, h = c.h || 1160, a = eOut(pr(ct, 0, 0.4));
  if (a <= 0) return;
  const t0 = c.startT != null ? c.startT : 0.5, st = c.step || 0.06, bw = (w - 60) / P.nb, x0 = cx - (w - 60) / 2, top = cy - h / 2;
  const pegTop = top + 150, rh = Math.min(48, (h * 0.46) / P.rows), binTop = pegTop + P.rows * rh + 40, binBot = top + h - (c.zone && c.count !== false ? 175 : 120), binH = binBot - binTop;   // room for the bin labels above the live counter
  const zone = c.zone, inZone = i => zone && P.lo + i >= zone.from && P.lo + i <= zone.to, zc = (zone && zone.color) || '#ff4d5e';
  const maxC = Math.max(...P.cnt), perRow = 3, br = Math.min(bw / 7.2, binH / Math.ceil(maxC / perRow) / 2.1);
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 50);
  // board
  const g = ctx.createLinearGradient(0, top, 0, top + h); g.addColorStop(0, 'rgba(14,18,28,0.94)'); g.addColorStop(1, 'rgba(6,8,13,0.97)');
  ctx.fillStyle = g; rrect(cx - w / 2, top, w, h, 28); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 3; rrect(cx - w / 2, top, w, h, 28); ctx.stroke();
  if (c.title) { font(800, 34, 'Inter', '3px'); ctx.fillStyle = '#e8ebf0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.title.toUpperCase(), cx, top + 56); }
  if (c.each) { font(600, 24, 'Mono', '1px'); ctx.fillStyle = '#8a93a3'; ctx.textAlign = 'center'; ctx.fillText(c.each, cx, top + 100); }
  // funnel at the top
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.beginPath(); ctx.moveTo(cx - 70, pegTop - 46); ctx.lineTo(cx + 70, pegTop - 46); ctx.lineTo(cx + 18, pegTop - 14); ctx.lineTo(cx - 18, pegTop - 14); ctx.closePath(); ctx.fill();
  // zone backdrop + label
  if (zone) {
    const i0 = zone.from - P.lo, i1 = zone.to - P.lo, zx = x0 + i0 * bw, zw = (i1 - i0 + 1) * bw, pulse = 0.5 + 0.5 * Math.sin(ct * 4);
    ctx.fillStyle = rgba(zc, 0.13 + 0.05 * pulse); rrect(zx + 2, binTop - 6, zw - 4, binH + 12, 12); ctx.fill();
    ctx.strokeStyle = rgba(zc, 0.7); ctx.lineWidth = 3; ctx.setLineDash([10, 8]); rrect(zx + 2, binTop - 6, zw - 4, binH + 12, 12); ctx.stroke(); ctx.setLineDash([]);
    if (zone.label) { font(900, 26, 'Inter', '3px'); ctx.fillStyle = zc; ctx.textAlign = 'center'; ctx.fillText(zone.label.toUpperCase(), zx + zw / 2, binTop - 30); }
  }
  // pegs (flash when hit)
  const hitAt = {};
  for (const b of P.balls) { const bt = ct - t0 - b.rel; if (bt < 0) continue; const r = Math.floor(bt / st); if (r >= 0 && r < P.rows) { let off = 0; for (let q = 0; q < r; q++) off += b.moves[q]; hitAt[r + ':' + off] = 1 - (bt - r * st) / st; } }
  for (let r = 0; r < P.rows; r++) for (let j = 0; j <= r; j++) {
    const px = cx + (j - r / 2) * bw, py = pegTop + r * rh, f = hitAt[r + ':' + j] || 0;
    ctx.fillStyle = f > 0 ? `rgba(255,255,255,${0.5 + 0.5 * f})` : 'rgba(170,185,210,0.55)';
    ctx.beginPath(); ctx.arc(px, py, 5 + 4 * f, 0, 7); ctx.fill();
    if (f > 0) { ctx.fillStyle = `rgba(255,255,255,${0.25 * f})`; ctx.beginPath(); ctx.arc(px, py, 16, 0, 7); ctx.fill(); }
  }
  // bins
  for (let i = 0; i <= P.nb; i++) { ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x0 + i * bw - 2, binTop, 4, binH); }
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x0 - 2, binBot, P.nb * bw + 4, 5);
  font(800, Math.min(30, bw * 0.42), 'Inter'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < P.nb; i++) { const lab = i === 0 && c.firstLabel ? c.firstLabel : String(P.lo + i); ctx.fillStyle = inZone(i) ? zc : '#c9cfd9'; if (i === 0 && c.firstLabel) font(800, Math.min(20, bw * 0.3), 'Inter'); else font(800, Math.min(30, bw * 0.42), 'Inter'); ctx.fillText(lab, x0 + (i + 0.5) * bw, binBot + 34); }
  // balls
  let landed = 0, landedZone = 0;
  const bc = c.ballColor || '#ffffff';
  for (const b of P.balls) {
    const bt = ct - t0 - b.rel; if (bt < 0) continue;
    let x, y, done = false;
    if (bt < P.rows * st) {
      const r = Math.floor(bt / st), f = (bt - r * st) / st; let off = 0; for (let q = 0; q < r; q++) off += b.moves[q];
      const xa = cx + (off - r / 2) * bw, xb = cx + (off + b.moves[r] - (r + 1) / 2) * bw;
      x = lerp(xa, xb, f); y = pegTop + r * rh - br - 4 + f * rh - Math.sin(f * Math.PI) * rh * 0.35;
    } else {
      const fall = bt - P.rows * st, row = Math.floor(b.slot / perRow), col = b.slot % perRow;
      const tx = x0 + (b.bin + 0.5) * bw + (col - 1) * br * 2.05 + (row % 2 ? br * 0.5 : 0), ty = binBot - br - row * br * 1.85;
      const sx = cx + (b.bin - P.rows / 2) * bw, sy = pegTop + P.rows * rh - br, k = clamp(fall / 0.28, 0, 1);
      x = lerp(sx, tx, Math.min(1, k * 1.4)); y = lerp(sy, ty, k * k); done = k >= 1;
    }
    if (done) { landed++; if (inZone(b.bin)) landedZone++; }
    const col = done && inZone(b.bin) ? zc : bc;
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, br, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.arc(x + br * 0.25, y + br * 0.25, br * 0.6, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(x - br * 0.35, y - br * 0.35, br * 0.28, 0, 7); ctx.fill();
  }
  // live counter for the zone
  if (zone && c.count !== false) {
    const v = Math.round(landedZone / P.n * 100), done = landed >= P.n, lab = (c.count && c.count.label) || 'of seasons';
    font(900, 88, 'Inter', '-2px'); const nw = ctx.measureText(v + '%').width; font(700, 30, 'Inter', '1px'); const lw = ctx.measureText(lab).width + 22, x0 = cx - (nw + lw) / 2;
    font(900, 88, 'Inter', '-2px'); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = done ? zc : '#ffffff'; ctx.fillText(v + '%', x0, top + h - 58);
    font(700, 30, 'Inter', '1px'); ctx.fillStyle = '#c9cfd9'; ctx.fillText(lab, x0 + nw + 22, top + h - 52);
  }
  ctx.restore();
  if (c.stamp && c.stampT != null) {
    const k = pr(ct, c.stampT, 0.25); if (k > 0) {
      const s = lerp(2.2, 1, eOut(k)), sc = c.stamp.color || zc, yy = c.stamp.y != null ? c.stamp.y : binTop - 150;
      ctx.save(); ctx.translate(cx, yy); ctx.rotate(-0.08); ctx.scale(s, s); ctx.globalAlpha *= Math.min(1, k * 2);
      font(900, 120, 'Inter', '-2px'); const tw = ctx.measureText(c.stamp.text).width + 80;
      ctx.fillStyle = 'rgba(8,10,15,0.9)'; rrect(-tw / 2, -84, tw, 168, 22); ctx.fill(); ctx.strokeStyle = sc; ctx.lineWidth = 10; rrect(-tw / 2, -84, tw, 168, 22); ctx.stroke();
      ctx.fillStyle = sc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.stamp.text, 0, 6);
      if (c.stamp.sub) { font(800, 30, 'Inter', '2px'); const sw = ctx.measureText(c.stamp.sub).width + 40; ctx.fillStyle = 'rgba(8,10,15,0.92)'; rrect(-sw / 2, 96, sw, 54, 27); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(c.stamp.sub, 0, 124); }
      ctx.restore();
    }
  }
};
CARDS.plinko.noSlide = true;
CARDS.plinko.events = c => {
  const P = plinkoPlan(c), t0 = c.startT != null ? c.startT : 0.5, end = t0 + (c.dur || 3.2) + P.rows * (c.step || 0.06), ev = [{ t: 0.05, type: 'whoosh' }];
  for (let t = t0 + 0.1; t < Math.min(end, t0 + 4); t += 0.06) ev.push({ t, type: 'tick' });
  ev.push({ t: end + 0.2, type: 'pop' });
  if (c.stampT != null) ev.push({ t: c.stampT + 0.12, type: 'impact' });
  return ev;
};

// ---------- route map: a career or a journey on a dot-matrix map ----------
// {type: "route", stops: [{name, sub, lon, lat, value, badge, color, t|at, dur (travel s, default 0.8), dx, dy (label offset)}], view: [lonW, latS, lonE, latN] (default: fits the stops),
//  total: {label, prefix, suffix} (counts the values reached), title, w, h, step (map dot spacing in degrees, 0.5), land, line (colours)}
let LAND = null;
function landAt(lon, lat) {
  if (!LAND) { const s = atob(WORLD_MASK.b64); LAND = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) LAND[i] = s.charCodeAt(i); }
  const M = WORLD_MASK, col = Math.floor((lon + 180) / M.res), row = Math.floor((90 - lat) / M.res);
  if (col < 0 || col >= M.w || row < 0 || row >= M.h) return false;
  const i = row * M.w + col; return (LAND[i >> 3] >> (7 - (i & 7))) & 1;
}
CARDS.route = function (c, ct, cx, cy) {
  const w = c.w || 1000, h = c.h || 900, a = eOut(pr(ct, 0, 0.45)), stops = c.stops || [];
  if (a <= 0) return;
  const lons = stops.map(s => s.lon), lats = stops.map(s => s.lat);
  let [l0, b0, l1, b1] = c.view || [Math.min(...lons) - 6, Math.min(...lats) - 6, Math.max(...lons) + 6, Math.max(...lats) + 6];
  const kx = Math.cos((b0 + b1) / 2 * Math.PI / 180), pad = 40, top = cy - h / 2, mapTop = top + (c.title ? 90 : 30), mapH = h - (c.title ? 90 : 30) - (c.total ? 150 : 30);
  const sx = (w - 2 * pad) / ((l1 - l0) * kx), sy = mapH / (b1 - b0), s = Math.min(sx, sy) * (1 + 0.04 * Math.min(1, ct / 8));
  const mx = (l0 + l1) / 2, my = (b0 + b1) / 2, ccy = mapTop + mapH / 2;
  const X = lon => cx + (lon - mx) * kx * s, Y = lat => ccy - (lat - my) * s;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 50);
  const g = ctx.createLinearGradient(0, top, 0, top + h); g.addColorStop(0, 'rgba(10,22,38,0.96)'); g.addColorStop(1, 'rgba(5,10,18,0.98)');
  ctx.fillStyle = g; rrect(cx - w / 2, top, w, h, 28); ctx.fill(); ctx.strokeStyle = 'rgba(120,180,255,0.25)'; ctx.lineWidth = 3; rrect(cx - w / 2, top, w, h, 28); ctx.stroke();
  ctx.save(); rrect(cx - w / 2 + 6, mapTop, w - 12, mapH, 18); ctx.clip();
  const stp = c.step || 0.5, rad = clamp(stp * kx * s * 0.36, 1.6, 6), lc = c.land || '#4f7fa8';
  const la0 = Math.floor((my - (mapH / 2) / s) / stp) * stp - stp, la1 = my + (mapH / 2) / s + stp, lo0 = Math.floor((mx - (w / 2) / (kx * s)) / stp) * stp - stp, lo1 = mx + (w / 2) / (kx * s) + stp;
  ctx.fillStyle = lc;
  for (let lat = la0; lat <= la1; lat += stp) for (let lon = lo0; lon <= lo1; lon += stp) if (landAt(lon + stp / 2, lat + stp / 2)) { ctx.beginPath(); ctx.arc(X(lon + stp / 2), Y(lat + stp / 2), rad, 0, 7); ctx.fill(); }
  // legs: a glowing gold arc from each stop to the next, drawn as the marker travels
  const lineC = c.line || '#f1c453', T = stops.map((st, i) => st.t != null ? st.t : 0.6 + i * 1.1);
  let total = 0, head = null;
  stops.forEach((st, i) => {
    const arr = T[i], d = st.dur || 0.8;
    const fi = st.from === false ? -1 : st.from != null ? st.from : i - 1;
    if (fi >= 0) {
      const p0 = [X(stops[fi].lon), Y(stops[fi].lat)], p1 = [X(st.lon), Y(st.lat)], k = ease(pr(ct, arr - d, d));
      if (k > 0) {
        const mxp = (p0[0] + p1[0]) / 2, myp = (p0[1] + p1[1]) / 2, L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, nx = -(p1[1] - p0[1]) / L, ny = (p1[0] - p0[0]) / L;
        const bend = (st.bend != null ? st.bend : 0.28) * L * (ny > 0 ? -1 : 1), q = [mxp + nx * bend, myp + ny * bend];
        const pt = u => [(1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * q[0] + u * u * p1[0], (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * q[1] + u * u * p1[1]];
        const lc2 = st.line || lineC; ctx.save(); ctx.strokeStyle = lc2; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.shadowColor = lc2; ctx.shadowBlur = 16; ctx.setLineDash([2, 14]);
        ctx.beginPath(); for (let u = 0; u <= k + 1e-6; u += 0.02) { const p = pt(Math.min(u, k)); u ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); } ctx.stroke(); ctx.restore();
        if (k < 1) head = pt(k);
      }
    }
  });
  // pins + labels
  stops.forEach((st, i) => {
    const arr = T[i], k = eBack(pr(ct, arr, 0.35)); if (k <= 0 || st.pin === false) return;
    if (ct >= arr) total += st.value || 0;
    const x = X(st.lon), y = Y(st.lat), col = st.color || lineC, rp = pr(ct, arr, 0.8);
    if (ct >= arr && rp < 1) { ctx.strokeStyle = rgba('#ffffff', 0.7 * (1 - rp)); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 14 + rp * 70, 0, 7); ctx.stroke(); }
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = col; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill(); ctx.stroke();
    const ls = c.labelScale || 1.25; ctx.scale(ls, ls);   // the chips read on a phone (labelScale: 1 = the old size)
    const lx = (st.dx != null ? st.dx : 0) / ls, ly = (st.dy != null ? st.dy : -58) / ls;
    if (st.badge) drawBadge(lx - 84, ly, 62, st.badge);
    font(900, 30, 'Inter'); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const name = st.name || '', vtxt = st.value != null ? (st.prefix != null ? st.prefix : '+') + st.value + (st.suffix || '') : '';
    const nw = ctx.measureText(name).width; font(900, 34, 'Inter'); const vw = vtxt ? ctx.measureText(vtxt).width + 18 : 0, bw = Math.max(nw, 60) + vw + 34;
    const bx = lx - (st.badge ? 46 : bw / 2);
    ctx.fillStyle = 'rgba(8,10,15,0.9)'; rrect(bx, ly - 30, bw, 60, 16); ctx.fill();
    font(800, 28, 'Inter'); ctx.fillStyle = '#fff'; ctx.fillText(name, bx + 16, ly + 1);
    if (vtxt) { font(900, 32, 'Inter'); ctx.fillStyle = '#f1c453'; ctx.fillText(vtxt, bx + 16 + Math.max(nw, 60) + 12, ly + 1); }
    if (st.sub) { font(700, 20, 'Mono', '1px'); ctx.fillStyle = '#9fb3cc'; ctx.fillText(st.sub.toUpperCase(), bx + 16, ly + 46); }
    ctx.restore();
  });
  if (head) { ctx.save(); ctx.shadowColor = '#fff'; ctx.shadowBlur = 24; drawBall(head[0], head[1], 16); ctx.restore(); }
  ctx.restore();   // map clip
  if (c.title) { font(800, 34, 'Inter', '3px'); ctx.fillStyle = '#e8ebf0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.title.toUpperCase(), cx, top + 50); }
  if (c.total) {   // running total, counting up as each stop's goals land
    let shown = 0; stops.forEach((st, i) => { const k = eOut(pr(ct, T[i], 0.6)); shown += (st.value || 0) * k; });
    const txt = (c.total.prefix || '') + Math.round(shown).toLocaleString('en-GB') + (c.total.suffix || ''), lab = (c.total.label || '').toUpperCase();
    font(900, 104, 'Inter', '-3px'); const nw = ctx.measureText(txt).width; font(700, 28, 'Inter', '2px'); const lw = lab ? ctx.measureText(lab).width + 24 : 0, x0 = cx - (nw + lw) / 2;
    font(900, 104, 'Inter', '-3px'); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f1c453'; ctx.fillText(txt, x0, top + h - 78);
    if (lab) { font(700, 28, 'Inter', '2px'); ctx.fillStyle = '#c9cfd9'; ctx.fillText(lab, x0 + nw + 24, top + h - 70); }
  }
  ctx.restore();
};
CARDS.route.noSlide = true;
CARDS.route.events = c => { const ev = [{ t: 0.05, type: 'whoosh' }]; (c.stops || []).forEach((st, i) => { const t = st.t != null ? st.t : 0.6 + i * 1.1; if (st.from === false || (st.from == null && !i)) { ev.push({ t, type: 'pop' }); return; } if (i) ev.push({ t: t - (st.dur || 0.8), type: 'swish' }); ev.push({ t, type: 'pop' }); }); return ev; };

// ---------- heat-map calendar ----------
// {type: "heatcal", from: "2026-01" (first month), months: 12, days: {"2026-03-14": 2, ...} (goals that day), played: [dates] (match days, outlined),
//  sweepT|sweepAt + sweep (s, default 2.4): a playhead runs through the days and lights each one, counter: {label: "{n} goals"},
//  ghost: {date: value} (projected days, dashed and pulsing), mark: {date, label, t|at} (gold ring on one day), title, w, color, cols (4)}
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
function hcDays(c) {
  if (c._days) return c._days;
  const [y0, m0] = (c.from || '2026-01').split('-').map(Number), n = c.months || 12, out = [];
  for (let k = 0; k < n; k++) {
    const y = y0 + Math.floor((m0 - 1 + k) / 12), m = (m0 - 1 + k) % 12, nd = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), first = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
    for (let d = 1; d <= nd; d++) { const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`; out.push({ k, y, m, d, key, cell: first + d - 1 }); }
  }
  c._days = out; return out;
}
CARDS.heatcal = function (c, ct, cx, cy) {
  const days = hcDays(c), n = c.months || 12, cols = c.cols || 4, rows = Math.ceil(n / cols), w = c.w || 1000, a = eOut(pr(ct, 0, 0.45));
  if (a <= 0) return;
  const bw = (w - 60) / cols, cell = Math.min(34, (bw - 16) / 7), bh = cell * 6 + 46, h = (c.title ? 96 : 30) + rows * bh + (c.counter ? 140 : 30), top = cy - h / 2;
  const col = c.color || S.accent, s0 = c.sweepT != null ? c.sweepT : 0.5, sw = c.sweep || 2.4, play = pr(ct, s0, sw), N = days.length, head = play * N;
  const vals = c.days || {}, ghost = c.ghost || {}, played = new Set(c.played || []);
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 50);
  ctx.fillStyle = 'rgba(8,11,17,0.93)'; rrect(cx - w / 2, top, w, h, 28); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 3; rrect(cx - w / 2, top, w, h, 28); ctx.stroke();
  if (c.title) { font(800, 34, 'Inter', '3px'); ctx.fillStyle = '#e8ebf0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.title.toUpperCase(), cx, top + 52); }
  const gy = top + (c.title ? 96 : 30);
  let count = 0, markXY = null;
  for (let k = 0; k < n; k++) {
    const bx = cx - w / 2 + 30 + (k % cols) * bw, by = gy + Math.floor(k / cols) * bh;
    const d0 = days.find(d => d.k === k);
    font(800, 22, 'Mono', '3px'); ctx.fillStyle = '#8a93a3'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(MONTHS[d0.m] + (d0.m === 0 || k === 0 ? ' ' + String(d0.y).slice(2) : ''), bx + 4, by + 16);
  }
  days.forEach((d, idx) => {
    const bx = cx - w / 2 + 30 + (d.k % cols) * bw, by = gy + Math.floor(d.k / cols) * bh + 38, x = bx + (d.cell % 7) * (cell + 2), y = by + Math.floor(d.cell / 7) * (cell + 2);
    const v = vals[d.key] || 0, lit = idx < head, gv = ghost[d.key];
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; rrect(x, y, cell - 2, cell - 2, 6); ctx.fill();
    if (played.has(d.key) && lit) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; rrect(x + 1, y + 1, cell - 4, cell - 4, 5); ctx.stroke(); }
    if (v && lit) {
      count += v; const age = (head - idx) / N * sw, pop = 1 + 0.6 * Math.max(0, 1 - age / 0.3), cc = v >= 3 ? '#f1c453' : v === 2 ? col : rgba(col, 0.62);
      ctx.save(); ctx.translate(x + cell / 2 - 1, y + cell / 2 - 1); ctx.scale(pop, pop); ctx.fillStyle = cc; if (v >= 2) { ctx.shadowColor = cc; ctx.shadowBlur = 14; } rrect(-cell / 2 + 1, -cell / 2 + 1, cell - 2, cell - 2, 6); ctx.fill();
      if (v > 1) { ctx.shadowBlur = 0; font(900, cell * 0.55, 'Inter'); ctx.fillStyle = '#0b0e14'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(v), 0, 1); }
      ctx.restore();
    }
    if (gv != null && ct >= (c.ghostT != null ? c.ghostT : s0 + sw)) {
      const pulse = 0.55 + 0.45 * Math.sin(ct * 5 + idx * 0.3), al = clamp(gv, 0.15, 1) * pulse;
      ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = rgba(col, 0.9); ctx.lineWidth = 2.5; rrect(x + 1, y + 1, cell - 4, cell - 4, 6); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = rgba(col, 0.45 * al); rrect(x + 1, y + 1, cell - 4, cell - 4, 6); ctx.fill(); ctx.restore();
    }
    if (c.mark && c.mark.date === d.key) markXY = [x + cell / 2 - 1, y + cell / 2 - 1];
  });
  if (markXY && c.mark.t != null) {
    const k = eBack(pr(ct, c.mark.t, 0.45));
    if (k > 0) {
      const [x, y] = markXY, pulse = 1 + 0.08 * Math.sin(ct * 6);
      ctx.save(); ctx.translate(x, y); ctx.scale(k * pulse, k * pulse); ctx.strokeStyle = '#f1c453'; ctx.lineWidth = 6; ctx.shadowColor = '#f1c453'; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.arc(0, 0, cell * 0.95, 0, 7); ctx.stroke(); ctx.fillStyle = '#f1c453'; rrect(-cell / 2 + 1, -cell / 2 + 1, cell - 2, cell - 2, 6); ctx.fill(); ctx.restore();
      if (c.mark.label) {
        ctx.save(); const lk = eOut(pr(ct, c.mark.t + 0.2, 0.35)); ctx.globalAlpha *= lk;
        const lx = clamp(x, cx - w / 2 + 170, cx + w / 2 - 170), ly = y - cell * 1.7;
        ctx.strokeStyle = '#f1c453'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - cell); ctx.lineTo(lx, ly + 24); ctx.stroke();
        pill(c.mark.label, lx, ly, 28, '#f1c453', '#0b0e14'); ctx.restore();
      }
    }
  }
  if (c.counter) {
    const txt = (c.counter.label || '{n}').replace('{n}', String(count));
    font(900, 64, 'Inter', '-1px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = play >= 1 ? '#f1c453' : '#ffffff'; ctx.fillText(txt, cx, top + h - 72);
  }
  ctx.restore();
};
CARDS.heatcal.noSlide = true;
CARDS.heatcal.events = c => {
  const days = hcDays(c), s0 = c.sweepT != null ? c.sweepT : 0.5, sw = c.sweep || 2.4, ev = [{ t: 0.05, type: 'swish' }], vals = c.days || {};
  let last = -1; days.forEach((d, i) => { if (vals[d.key]) { const t = s0 + i / days.length * sw; if (t - last > 0.09) { ev.push({ t, type: 'tick' }); last = t; } } });
  if (c.mark && c.mark.t != null) ev.push({ t: c.mark.t, type: 'impact' });
  return ev;
};

// ---------- odometer ----------
// {type: "odometer", from, to, rollT|rollAt + dur (one continuous roll), steps: [{value, t|at}] (or step by step), digits (4), target (gold + burst when reached),
//  togo: "{n} TO GO" (red chip, counts down to target), label, scale}
function odoValue(c, ct) {
  if (c.steps && c.steps.length) { let v = c.from; for (const s of c.steps) { const t = s.t != null ? s.t : 0.5, k = ease(pr(ct, t, s.dur || 0.45)); if (k > 0) v = lerp(v, s.value, k); } return v; }
  const t0 = c.rollT != null ? c.rollT : 0.5, d = c.dur || 2.2, u = pr(ct, t0, d);
  return lerp(c.from, c.to != null ? c.to : c.from, c.linear ? u : 1 - Math.pow(1 - u, 2.2));
}
CARDS.odometer = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.45)); if (k <= 0) return;
  const nd = c.digits || 4, sc = c.scale || 1, dw = 150 * sc, dh = 230 * sc, gap = 14 * sc, iw = nd * dw + (nd - 1) * gap, hw = iw + 80 * sc, hh = dh + 90 * sc;
  const v = odoValue(c, ct), hit = c.target != null && v >= c.target - 1e-6, hitT = hit ? (c._hitT != null && c._hitT <= ct ? c._hitT : (c._hitT = ct)) : (c._hitT = null), sinceHit = hit ? ct - hitT : 0;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  // housing
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 18;
  const hg = ctx.createLinearGradient(0, -hh / 2, 0, hh / 2);
  if (hit) { hg.addColorStop(0, '#fff2c2'); hg.addColorStop(0.5, '#e0ad3a'); hg.addColorStop(1, '#8a5d10'); } else { hg.addColorStop(0, '#d9dde3'); hg.addColorStop(0.5, '#8b929c'); hg.addColorStop(1, '#4a5058'); }
  ctx.fillStyle = hg; rrect(-hw / 2, -hh / 2, hw, hh, 30 * sc); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(sx * (hw / 2 - 22 * sc), sy * (hh / 2 - 22 * sc), 7 * sc, 0, 7); ctx.fill(); }   // screws
  ctx.fillStyle = '#07080b'; rrect(-iw / 2 - 12 * sc, -dh / 2 - 12 * sc, iw + 24 * sc, dh + 24 * sc, 16 * sc); ctx.fill();
  // drums: each digit rolls only while every lower digit is passing 9 -> 0 (real odometer carry)
  for (let p = 0; p < nd; p++) {
    const place = Math.pow(10, p), q = Math.floor(v / place), digit = q % 10, low = v - Math.floor(v / place) * place;
    const frac = p === 0 ? v - Math.floor(v) : (low >= place - 1 ? low - (place - 1) : 0);
    const x = iw / 2 - dw / 2 - p * (dw + gap), hide = p > 0 && Math.floor(v / place) === 0 && frac === 0 && c.zeros !== true;
    ctx.save(); rrect(x - dw / 2, -dh / 2, dw, dh, 10 * sc); ctx.clip();
    const dg = ctx.createLinearGradient(0, -dh / 2, 0, dh / 2); dg.addColorStop(0, '#0b0c10'); dg.addColorStop(0.5, hit ? '#3a2a08' : '#20232b'); dg.addColorStop(1, '#0b0c10');
    ctx.fillStyle = dg; ctx.fillRect(x - dw / 2, -dh / 2, dw, dh);
    if (!hide) {
      font(900, dh * 0.62, 'Inter', '0px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (let j = -1; j <= 1; j++) { const dd = (digit + j + 10) % 10, yy = (j - frac) * dh * 0.78, f = 1 - Math.min(1, Math.abs(yy) / (dh * 0.9));
        if (S.auditList && Math.abs(yy) > dh * 0.5) continue;   // outside the digit window: clipped, so the layout check must not count it
        ctx.save(); ctx.translate(x, yy); ctx.scale(1, 0.55 + 0.45 * f); ctx.fillStyle = hit ? `rgba(255,214,110,${0.25 + 0.75 * f})` : `rgba(255,255,255,${0.2 + 0.8 * f})`; ctx.fillText(String(dd), 0, 4); ctx.restore(); }
    }
    const sh = ctx.createLinearGradient(0, -dh / 2, 0, dh / 2); sh.addColorStop(0, 'rgba(0,0,0,0.85)'); sh.addColorStop(0.28, 'rgba(0,0,0,0)'); sh.addColorStop(0.72, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.85)');
    ctx.fillStyle = sh; ctx.fillRect(x - dw / 2, -dh / 2, dw, dh);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(x - dw / 2, -dh * 0.05, dw, 3);
    ctx.restore();
  }
  if (c.label) {   // the label sits on a dark pill under the housing (inside it, the digit window hid half of it)
    font(800, Math.max(22, 28 * sc), 'Inter', '4px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const lw = ctx.measureText(c.label.toUpperCase()).width + 44, ly = hh / 2 + 34;
    ctx.fillStyle = 'rgba(8,10,15,0.85)'; rrect(-lw / 2, ly - 24, lw, 48, 24); ctx.fill(); ctx.fillStyle = hit ? '#f1c453' : '#e6e8ec'; ctx.fillText(c.label.toUpperCase(), 0, ly + 1); }
  if (c.togo && c.target != null && !hit) {
    const left = Math.ceil(c.target - v - 1e-6), txt = c.togo.replace('{n}', String(left));
    ctx.save(); ctx.translate(hw / 2 - 40 * sc, -hh / 2 - 10 * sc); ctx.rotate(0.06); pill(txt, 0, 0, 30 * sc, '#d6283b', '#ffffff'); ctx.restore();
  }
  ctx.restore();
  if (hit && sinceHit < 2.2) {   // burst when the target is reached
    const R = rng(77); ctx.save();
    for (let i = 0; i < 70; i++) { const an = R() * 6.28, sp = 500 + R() * 900, tt = sinceHit, x = cx + Math.cos(an) * sp * tt, y = cy + Math.sin(an) * sp * tt + 900 * tt * tt;
      ctx.globalAlpha = Math.max(0, 1 - tt / 2.2); ctx.fillStyle = ['#f1c453', '#ffffff', S.accent, '#ff4d5e'][i % 4]; ctx.save(); ctx.translate(x, y); ctx.rotate(tt * 8 + i); ctx.fillRect(-9, -4, 18, 8); ctx.restore(); }
    const fl = 1 - pr(sinceHit, 0, 0.3); if (fl > 0) { ctx.globalAlpha = 0.5 * fl; ctx.fillStyle = '#fff6d8'; ctx.fillRect(0, 0, W, H); }
    ctx.restore();
  }
};
CARDS.odometer.noSlide = true;
CARDS.odometer.events = c => {
  const ev = [{ t: 0.05, type: 'pop' }];
  if (c.steps && c.steps.length) c.steps.forEach(s => ev.push({ t: (s.t != null ? s.t : 0.5) + 0.2, type: 'tick' }));
  else { const t0 = c.rollT != null ? c.rollT : 0.5, d = c.dur || 2.2, n = Math.abs((c.to || c.from) - c.from);
    for (let i = 1; i <= n; i++) { const u = 1 - Math.pow(1 - i / n, 1 / 2.2); ev.push({ t: t0 + (c.linear ? i / n : u) * d, type: 'tick' }); } }
  if (c.target != null) { const tt = c.steps && c.steps.length ? (c.steps.find(s => s.value >= c.target) || {}).t : (c.to >= c.target ? (c.rollT != null ? c.rollT : 0.5) + (c.dur || 2.2) : null); if (tt != null) ev.push({ t: tt + 0.3, type: 'impact' }, { t: tt + 0.35, type: 'crowd' }); }
  return ev;
};

// ---------- lift ----------
// League lift (built for videos/city-part-9: "bottom, then top four"): a lift shaft where every floor is a league position. The club's glass lift car (a drawn player
// inside, a stylised shield on the roof) rides between floors on words; the shaft scrolls past with speed streaks, the LED display above counts the floor,
// each floor passed ticks and the car dings on arrival. A rail on the right shows where the car is in the whole league.
// {type: "lift", floors: 20, from: 20, steps: [{to, t|at, dur, label, color}], startLabel, zone: {from, to, label, color} (top), danger: {from, to, label, color} (bottom),
//  player (the look inside the car), badge, color (car), title, w (620), h (1180), floorH (180), rail: true}
function liftPos(c, ct) {
  let p = c.from != null ? c.from : (c.floors || 20);
  for (const s of (c.steps || [])) {
    const t = s.t != null ? s.t : 99, d = s.dur || liftDur(Math.abs(s.to - p)), u = pr(ct, t, d);
    if (u <= 0) break;
    const a = p; p = lerp(a, s.to, ease(u));
    if (u >= 1) { const since = ct - t - d; p += Math.sign(s.to - a) * 0.07 * Math.sin(since * 16) * Math.exp(-since * 7); }   // the car settles with a small bounce
  }
  return p;
}
const liftDur = n => Math.max(0.6, 0.3 + 0.1 * n);
const ordinal = n => { const m = n % 100; return (m > 10 && m < 14) ? 'TH' : (['TH', 'ST', 'ND', 'RD'][n % 10] || 'TH'); };
CARDS.lift = function (c, ct, cx, cy) {
  const k = eOut(pr(ct, 0, 0.45)); if (k <= 0) return;
  const F = c.floors || 20, w = c.w || 620, h = c.h || 1180, fh = c.floorH || 250, dispH = 150, sTop = -h / 2 + dispH + 56, sh = h / 2 - sTop;
  const zone = c.zone, dang = c.danger, inZ = (f, z) => z && f >= z.from && f <= z.to;
  const p = liftPos(c, ct), v = (p - liftPos(c, ct - 1 / 60)) * 60, sp = Math.min(1, Math.abs(v) / 9), fl = Math.round(p);
  const carW = c.carW || 340, carH = c.carH || Math.min(fh - 30, 220), carMid = sTop + sh * 0.55, carBot = carMid + carH / 2;
  const slabY = f => carBot - (p - f) * fh;   // floor f's slab on screen (the car stands on it when p = f)
  const zc = (zone && zone.color) || '#21c55d', dc = (dang && dang.color) || '#ff4d5e', carC = c.color || '#6CABDD';
  const lastStep = (c.steps || []).filter(s => s.t != null && ct >= s.t + (s.dur || 0.6)).pop(), arr = lastStep ? ct - lastStep.t - (lastStep.dur || liftDur(Math.abs(lastStep.to - (c.from || F)))) : 9;
  const ox = c.rail === false ? 0 : -34;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx + ox, cy + (1 - k) * 60);
  // --- LED floor display over the shaft
  const dw = 470;
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14;
  const mg = ctx.createLinearGradient(0, -h / 2, 0, -h / 2 + dispH); mg.addColorStop(0, '#9aa1ab'); mg.addColorStop(0.5, '#4d535c'); mg.addColorStop(1, '#2a2e35');
  ctx.fillStyle = mg; rrect(-dw / 2, -h / 2, dw, dispH, 22); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#07080b'; rrect(-dw / 2 + 16, -h / 2 + 16, dw - 32, dispH - 32, 14); ctx.fill();
  const dcol = inZ(fl, zone) ? '#f1c453' : inZ(fl, dang) ? dc : '#ffb347', blink = inZ(fl, dang) && Math.abs(v) < 0.3 ? 0.65 + 0.35 * Math.abs(Math.sin(ct * 5)) : 1;
  const up = v < -0.3, down = v > 0.3;
  ctx.save(); ctx.translate(-dw / 2 + 74, -h / 2 + dispH / 2); ctx.fillStyle = up ? '#21c55d' : down ? dc : 'rgba(255,255,255,0.12)';
  ctx.beginPath(); if (down) { ctx.moveTo(-26, -18); ctx.lineTo(26, -18); ctx.lineTo(0, 22); } else { ctx.moveTo(-26, 18); ctx.lineTo(26, 18); ctx.lineTo(0, -22); } ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.save(); ctx.globalAlpha *= blink; ctx.shadowColor = dcol; ctx.shadowBlur = 24; font(900, 104, 'Mono', '0px'); ctx.fillStyle = dcol; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  const nx = dw / 2 - 118; ctx.fillText(String(fl), nx, -h / 2 + dispH / 2 + 6); font(900, 38, 'Mono', '2px'); ctx.textAlign = 'left'; ctx.fillText(ordinal(fl), nx + 8, -h / 2 + dispH / 2 - 22); ctx.restore();
  if (c.title) { font(700, 23, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.title.toUpperCase(), 0, -h / 2 + dispH + 30); }
  // --- the shaft
  ctx.save(); rrect(-w / 2, sTop, w, sh, 24); ctx.clip();
  const bg = ctx.createLinearGradient(-w / 2, 0, w / 2, 0); bg.addColorStop(0, '#171b22'); bg.addColorStop(0.5, '#232833'); bg.addColorStop(1, '#14171d'); ctx.fillStyle = bg; ctx.fillRect(-w / 2, sTop, w, sh);
  for (let f = 1; f <= F; f++) {
    const y = slabY(f), top = y - fh; if (top > h / 2 || y < sTop - 20) continue;
    const zz = inZ(f, zone) ? zc : inZ(f, dang) ? dc : null;
    if (zz) { ctx.fillStyle = zz; ctx.globalAlpha *= 0.16; ctx.fillRect(-w / 2, top, w, fh); ctx.globalAlpha /= 0.16; }
    const edge = Math.min(y - fh / 2 - 40 - sTop, h / 2 - (y - fh / 2 + 52));   // the number fades out as it nears the window's edge (never half-clipped)
    ctx.save(); ctx.translate(-w / 2 + 66, y - fh / 2); ctx.scale(1, 1 + sp * 0.9); ctx.globalAlpha *= (1 - sp * 0.45) * Math.max(0, Math.min(1, edge / 40));
    font(900, 64, 'Inter', '-2px'); ctx.fillStyle = zz || 'rgba(255,255,255,0.32)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(f), 0, 0);
    font(800, 18, 'Mono', '2px'); ctx.fillText(ordinal(f), 0, 40); ctx.restore();
    const sg = ctx.createLinearGradient(0, y - 4, 0, y + 14); sg.addColorStop(0, '#5a616c'); sg.addColorStop(1, '#262a31'); ctx.fillStyle = sg; ctx.fillRect(-w / 2, y - 4, w, 18);
  }
  for (const [z, col, ink] of [[zone, zc, '#06140b'], [dang, dc, '#ffffff']]) {   // the zone's name runs up the right wall, beside the car
    if (!z || !z.label) continue; const ym = (slabY(z.to) + slabY(z.from) - fh) / 2;
    font(800, 22, 'Inter', '1px'); const half = (ctx.measureText(z.label.toUpperCase()).width + 24) / 2 + 6; if (ym - half < sTop || ym + half > h / 2) continue;   // only when the whole label is in the window
    ctx.save(); ctx.translate(w / 2 - 34, ym); ctx.rotate(-Math.PI / 2); pill(z.label.toUpperCase(), 0, 0, 22, col, ink); ctx.restore();
  }
  { const yb = slabY(F) + 14; if (yb < h / 2) {   // rock bottom: hazard stripes under the last floor
    ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, yb, w, h / 2 - yb); ctx.clip(); ctx.fillStyle = '#16130a'; ctx.fillRect(-w / 2, yb, w, h / 2 - yb);
    for (let x = -w / 2 - 80; x < w / 2 + 80; x += 56) { ctx.fillStyle = '#e9b949'; ctx.beginPath(); ctx.moveTo(x, yb); ctx.lineTo(x + 28, yb); ctx.lineTo(x + 28 - 40, yb + 40); ctx.lineTo(x - 40, yb + 40); ctx.closePath(); ctx.fill(); }
    ctx.restore(); } }
  for (const s of [-1, 1]) { const rx = s * (carW / 2 + 22); ctx.fillStyle = 'rgba(190,198,210,0.35)'; ctx.fillRect(rx - 4, sTop, 8, sh); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(rx - 4, sTop, 2, sh); }
  if (sp > 0.05) {   // speed streaks
    const R = rng(c.seed || 11); ctx.strokeStyle = '#ffffff'; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const x = -w / 2 + R() * w, L = 120 + R() * 260, yy = ((R() * 2000 + p * fh * 1.3) % (sh + L)) + sTop - L / 2;
      ctx.globalAlpha = (0.12 + R() * 0.3) * sp * k; ctx.lineWidth = 2 + R() * 3; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x, yy + L); ctx.stroke(); }
    ctx.globalAlpha = k;
  }
  // cables
  const shx = Math.sin(ct * 47) * 2.5 * sp, bob = Math.abs(v) < 0.2 ? Math.sin(ct * 2.4) * 3 : 0;
  ctx.strokeStyle = 'rgba(200,205,214,0.7)'; ctx.lineWidth = 4; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 46 + Math.sin(ct * 1.3 + s) * 3, sTop); ctx.lineTo(s * 46 + shx, carMid - carH / 2 - 30 + bob); ctx.stroke(); }
  // arrival glow
  if (arr < 0.9) { const g = 1 - arr / 0.9, R2 = carW * (0.6 + arr * 0.5); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rg = ctx.createRadialGradient(0, carMid, 0, 0, carMid, R2);
    const gc = (lastStep && lastStep.color) || (inZ(fl, zone) ? zc : inZ(fl, dang) ? dc : '#ffffff'); rg.addColorStop(0, gc); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.55 * g * k; ctx.fillStyle = rg; ctx.fillRect(-w / 2, carMid - R2, w, 2 * R2); ctx.restore(); }
  // --- the car
  ctx.save(); ctx.translate(shx, carMid + bob);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  ctx.fillStyle = carC; rrect(-carW / 2, -carH / 2, carW, carH, 16); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(-carW / 2, -carH / 2, carW, 20);   // roof strip
  const gx = -carW / 2 + 16, gy = -carH / 2 + 26, gw = carW - 32, gh = carH - 42;
  ctx.save(); rrect(gx, gy, gw, gh, 10); ctx.clip();
  const ig = ctx.createLinearGradient(0, gy, 0, gy + gh); ig.addColorStop(0, '#dfe8ef'); ig.addColorStop(1, '#9fb0bf'); ctx.fillStyle = ig; ctx.fillRect(gx, gy, gw, gh);
  if (c.player) drawPlayer(0, gy + gh * 2.12, gh * 2.0, Object.assign({ front: true, chest: true }, c.player), ct, 0, 1);
  ctx.globalAlpha *= 0.22; ctx.fillStyle = '#ffffff';
  for (const o of [-0.3, 0.12]) { ctx.beginPath(); ctx.moveTo(gx + gw * (0.5 + o), gy); ctx.lineTo(gx + gw * (0.62 + o), gy); ctx.lineTo(gx + gw * (0.36 + o), gy + gh); ctx.lineTo(gx + gw * (0.24 + o), gy + gh); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(0, gy + gh); ctx.stroke();   // the doors' seam
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3; rrect(gx, gy, gw, gh, 10); ctx.stroke();
  if (c.badge) drawBadge(0, -carH / 2 - 26, 62, c.badge);
  ctx.restore();
  // step label under the car
  const lab = lastStep ? lastStep.label : c.startLabel;
  if (lab && Math.abs(v) < 0.4) { const lk = lastStep ? eBack(pr(arr, 0.05, 0.35)) : 1; if (lk > 0) { ctx.save(); ctx.translate(0, carMid + carH / 2 + 52); ctx.scale(lk, lk);
    pill(lab.toUpperCase(), 0, 0, 26, 'rgba(8,10,15,0.92)', inZ(fl, zone) ? '#f1c453' : inZ(fl, dang) ? '#ff8a95' : '#ffffff'); ctx.restore(); } }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 3; rrect(-w / 2, sTop, w, sh, 24); ctx.stroke();
  // --- the rail: the whole league, with the car's place on it
  if (c.rail !== false) {
    const rx = w / 2 + 52, r0 = sTop + 30, r1 = h / 2 - 30, fy = f => lerp(r0, r1, (f - 1) / Math.max(1, F - 1));
    ctx.fillStyle = 'rgba(8,10,15,0.85)'; rrect(rx - 24, r0 - 30, 48, r1 - r0 + 60, 24); ctx.fill();
    for (let f = 1; f <= F; f++) { ctx.fillStyle = inZ(f, zone) ? zc : inZ(f, dang) ? dc : 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(rx, fy(f), 5, 0, 7); ctx.fill(); }
    font(800, 20, 'Mono', '0px'); ctx.fillStyle = '#e6e8ec'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('1', rx, r0 - 48); ctx.fillText(String(F), rx, r1 + 48);
    const my = fy(Math.max(1, Math.min(F, p)));
    ctx.save(); ctx.shadowColor = carC; ctx.shadowBlur = 18; ctx.fillStyle = carC; ctx.beginPath(); ctx.arc(rx, my, 16, 0, 7); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
  }
  ctx.restore();
};
CARDS.lift.noSlide = true;
CARDS.lift.events = c => {
  const ev = [{ t: 0.05, type: 'swish' }];
  let prev = Math.round(liftPos(c, 0));
  const steps = (c.steps || []).filter(s => s.t != null);
  for (const s of steps) {
    const d = s.dur || liftDur(Math.abs(s.to - prev)); if (Math.abs(s.to - prev) >= 3) ev.push({ t: s.t, type: 'whoosh' });
    for (let tt = s.t; tt <= s.t + d; tt += 1 / 120) { const f = Math.round(liftPos(c, tt)); if (f !== prev) { ev.push({ t: tt, type: 'tick' }); prev = f; } }
    ev.push({ t: s.t + d, type: 'ding' }); if (s.impact) ev.push({ t: s.t + d, type: 'impact' });
    prev = s.to;
  }
  return ev;
};

// ---------- rerate ----------
// Squad ratings update (built for videos/city-part-9; user, 10 Dec 2026: "do this for all players on the team… keeps the viewer updated on who's in the team and what rating
// they are"): a team sheet listing every player with his old rating; one by one each new rating rolls in beside it with a green ▲ / red ▼ / grey = chip, a new signing gets a
// gold NEW, and the bench sits under a divider. focus moves a gold highlight down the names as the voice says them.
// {type: "rerate", title, sub, oldHead ("PART 8"), newHead ("NOW"), rows: [{pos, name, from (null = new), to, bench, t|at}], start (0.7), step (0.16), focus: [{name, t|at}], w (960), rowH (86)}
const rerateT = (c, i, r) => r.t != null ? r.t : (c.start != null ? c.start : 0.7) + i * (c.step != null ? c.step : 0.16);
CARDS.rerate = function (c, ct, cx, cy) {
  const k = eOut(pr(ct, 0, 0.4)); if (k <= 0) return;
  const rows = c.rows || [], w = c.w || 960, rh = c.rowH || 86, head = 130, nb = rows.filter(r => r.bench).length, div = nb ? 44 : 0;
  const h = head + rows.length * rh + div + 20, x0 = -w / 2, top = -h / 2;
  const fz = 1 + Math.min(c.pushMax || 0.08, (c.push != null ? c.push : 0.02) * ct);   // a slow push-in (anchored at the top edge, so it grows away from the headline) and a gentle float
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy + (1 - k) * 50 + Math.sin(ct * 1.3) * 6); ctx.rotate(Math.sin(ct * 0.9) * 0.006);
  ctx.translate(0, top); ctx.scale(fz, fz); ctx.translate(0, -top);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  ctx.fillStyle = 'rgba(11,13,19,0.93)'; rrect(x0, top, w, h, 28); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; rrect(x0, top, w, h, 28); ctx.stroke();
  // header: title, sub line, column heads
  const oldX = x0 + w - 330, newX = x0 + w - 190, chipX = x0 + w - 72;
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  if (c.title) { let z = 34; font(900, z, 'Inter', '1px'); while (ctx.measureText(c.title.toUpperCase()).width > w - 80 && z > 20) { z -= 1; font(900, z, 'Inter', '1px'); }
    ctx.fillStyle = '#ffffff'; ctx.fillText(c.title.toUpperCase(), x0 + 40, top + 56); }
  if (c.sub) { let z = 19, ls = 3; font(600, z, 'Mono', ls + 'px'); while (ctx.measureText(c.sub.toUpperCase()).width > w - 80 && z > 13) { z -= 1; ls = Math.max(1, ls - 0.4); font(600, z, 'Mono', ls + 'px'); }
    ctx.fillStyle = '#8d94a1'; ctx.fillText(c.sub.toUpperCase(), x0 + 40, top + 92); }
  font(800, 18, 'Mono', '3px'); ctx.fillStyle = '#6f7785'; ctx.textAlign = 'center';
  ctx.fillText((c.oldHead || 'BEFORE').toUpperCase(), oldX - 28, top + head - 10); ctx.fillText((c.newHead || 'NOW').toUpperCase(), newX, top + head - 10);
  // which row the voice is on
  const foc = (c.focus || []).filter(f => f.t != null && ct >= f.t).pop(), fk = foc ? eOut(pr(ct, foc.t, 0.25)) : 0;
  let y = top + head;
  rows.forEach((r, i) => {
    if (r.bench && !rows[i - 1].bench) {   // the bench divider
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(x0 + 40, y + div / 2); ctx.lineTo(x0 + w - 40, y + div / 2); ctx.stroke(); ctx.setLineDash([]);
      font(800, 17, 'Mono', '4px'); const bw = ctx.measureText('BENCH').width + 30; ctx.fillStyle = '#0b0d13'; ctx.fillRect(-bw / 2, y + div / 2 - 12, bw, 24);
      ctx.fillStyle = '#8d94a1'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('BENCH', 0, y + div / 2 + 1); y += div;
    }
    const a = eOut(pr(ct, 0.1 + i * 0.04, 0.35)); if (a <= 0) { y += rh; return; }
    const ft = rerateT(c, i, r), u = pr(ct, ft, 0.32), uk = eOut(u), cy0 = y + rh / 2, up = r.from == null ? 0 : r.to - r.from;
    const col = r.from == null ? '#f1c453' : up > 0 ? '#3fe08a' : up < 0 ? '#ff5a6a' : '#ffffff';
    const on = foc && foc.name === r.name;
    ctx.save(); ctx.globalAlpha *= a * (r.bench ? 0.8 : 1); ctx.translate((1 - a) * 70, 0);
    if (on) { ctx.translate(0, cy0); ctx.scale(1 + 0.03 * fk, 1 + 0.03 * fk); ctx.translate(0, -cy0); }
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.035)' : 'rgba(255,255,255,0.07)'; rrect(x0 + 18, y + 5, w - 36, rh - 10, 16); ctx.fill();
    if (u > 0 && u < 1.6) { ctx.fillStyle = col; ctx.globalAlpha *= 1; const fa = 0.22 * (1 - Math.min(1, (ct - ft) / 0.5)); if (fa > 0) { ctx.save(); ctx.globalAlpha *= fa; rrect(x0 + 18, y + 5, w - 36, rh - 10, 16); ctx.fill(); ctx.restore(); } }
    if (on) { ctx.save(); ctx.shadowColor = '#f1c453'; ctx.shadowBlur = 22 + 8 * Math.sin(ct * 6); ctx.strokeStyle = '#f1c453'; ctx.lineWidth = 4; ctx.globalAlpha *= fk; rrect(x0 + 18, y + 5, w - 36, rh - 10, 16); ctx.stroke(); ctx.restore(); }
    // position pill and name
    const pc = /GK/.test(r.pos) ? '#f1c453' : /B$|CB/.test(r.pos) ? '#5b9bff' : /M/.test(r.pos) ? '#3fe08a' : '#ff7a59';
    font(900, 19, 'Mono', '1px'); const pw = 70; ctx.fillStyle = pc; rrect(x0 + 40, cy0 - 17, pw, 34, 17); ctx.fill();
    ctx.fillStyle = '#0b0d13'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(r.pos).replace(/\d$/, ''), x0 + 40 + pw / 2, cy0 + 1);
    let nz = 36; font(800, nz, 'Inter', '0px'); while (ctx.measureText(r.name).width > oldX - 90 - (x0 + 130) && nz > 22) { nz -= 1; font(800, nz, 'Inter', '0px'); }
    ctx.fillStyle = '#f2f4f7'; ctx.textAlign = 'left'; ctx.fillText(r.name, x0 + 130, cy0 + 2);
    // the old rating (or NEW), the arrow, the new rating rolling in
    ctx.textAlign = 'right';
    if (r.from == null) pill('NEW', oldX, cy0, 20, '#f1c453', '#0b0d13', 'right');
    else { font(800, 40, 'Inter', '-1px'); ctx.fillStyle = '#8a92a0'; ctx.fillText(String(r.from), oldX, cy0 + 2); }
    const ax0 = oldX + 14, ax1 = lerp(ax0, ax0 + 46, uk);
    if (uk > 0.02) { ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(ax0, cy0); ctx.lineTo(ax1, cy0); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(ax1 + 9, cy0); ctx.lineTo(ax1 - 3, cy0 - 8); ctx.lineTo(ax1 - 3, cy0 + 8); ctx.fill(); }
    ctx.save(); rrect(newX - 70, y + 6, 140, rh - 12, 12); ctx.clip(); ctx.textAlign = 'center';
    font(900, 54, 'Inter', '-2px');
    // the waiting dash is drawn faint through globalAlpha (≤ 0.2, so the layout check ignores it as it rolls out past the incoming number)
    if (u <= 0) { ctx.save(); ctx.globalAlpha *= 0.2; ctx.fillStyle = '#ffffff'; ctx.fillText('–', newX, cy0 + 3); ctx.restore(); }
    else { if (uk < 1) { ctx.save(); ctx.globalAlpha *= 0.2 * (1 - uk); ctx.fillStyle = '#ffffff'; ctx.fillText('–', newX, cy0 + 3 - uk * rh); ctx.restore(); }   // the dash rolls up and out
      ctx.fillStyle = col; if (u >= 1) { ctx.shadowColor = col; ctx.shadowBlur = on ? 18 : 5; } ctx.fillText(String(r.to), newX, cy0 + 3 + (1 - uk) * rh); ctx.shadowBlur = 0; }
    ctx.restore();
    // the change chip
    const ck = eBack(pr(ct, ft + 0.2, 0.3));
    if (ck > 0) { ctx.save(); ctx.translate(chipX, cy0); ctx.scale(ck, ck);
      const txt = r.from == null ? 'IN' : up > 0 ? '▲' + up : up < 0 ? '▼' + (-up) : '=';
      pill(txt, 0, 0, 22, r.from == null ? 'rgba(241,196,83,0.22)' : up > 0 ? 'rgba(63,224,138,0.2)' : up < 0 ? 'rgba(255,90,106,0.22)' : 'rgba(255,255,255,0.12)', col);
      ctx.restore(); }
    ctx.restore();
    y += rh;
  });
  ctx.restore();
};
CARDS.rerate.noSlide = true;
CARDS.rerate.events = c => {
  const ev = [{ t: 0.05, type: 'swish' }];
  (c.rows || []).forEach((r, i) => ev.push({ t: rerateT(c, i, r), type: 'tick' }));
  (c.focus || []).forEach(f => { if (f.t != null) ev.push({ t: f.t, type: 'pop' }); });
  return ev;
};
