'use strict';
// Theo6k reel engine: draws every frame of a 9:16 football story reel on a canvas.
// The page exposes window.loadSpec(spec), window.getInfo() and window.frame(t).

const W = 1080, H = 1920, FOC = 1150, CY = H * 0.56, NEAR = 0.6;
const cv = document.getElementById('c');
let ctx = cv.getContext('2d');
const S = { spec: null, beats: [], dur: 0, events: [], accent: '#3FE0C5' };

// ---------- math ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const eOut = t => 1 - Math.pow(1 - t, 3);
const eBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const pr = (t, a, d) => clamp((t - a) / d, 0, 1);
function rng(seed) {
  let s = (Math.imul(seed | 0, 2654435761) >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
function hex(c) {
  c = c.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const n = parseInt(c, 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255];
}
function rgba(c, a = 1) { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; }
function shade(c, k) {
  const f = v => Math.round(clamp(k < 0 ? v * (1 + k) : v + (255 - v) * k, 0, 255));
  const [r, g, b] = hex(c);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function rrect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function font(weight, size, family = 'Inter', spacing = '0px') {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.letterSpacing = spacing;
}

// ---------- camera ----------
const CAMS = {
  aerial: { pos: [0, 115, -170], tgt: [0, 0, -6] },
  high: { pos: [0, 50, -72], tgt: [0, 0, 22] },
  stand: { pos: [0, 14, -70], tgt: [0, 3, 12] },
  pitch: { pos: [0, 2.6, -26], tgt: [0, 2.3, 20] },
  player: { pos: [0, 1.0, -4.6], tgt: [0, 1.0, 12] },
  side: { pos: [-75, 24, 0], tgt: [0, 0, 0] },
};
function camPreset(c) {
  if (!c) return CAMS.high;
  if (typeof c === 'string') return CAMS[c] || CAMS.high;
  return c;
}
function mkCam(pos, tgt) {
  const f = nrm(sub(tgt, pos));
  const r = nrm(cross([0, 1, 0], f));
  const u = cross(f, r);
  return { pos, f, r, u };
}
function toCam(c, p) { const d = sub(p, c.pos); return [dot(d, c.r), dot(d, c.u), dot(d, c.f)]; }
function proj(q) { return [W / 2 + FOC * q[0] / q[2], CY - FOC * q[1] / q[2], q[2]]; }

function camInBeat(i, lt) {
  const b = S.beats[i];
  if (b.orbit) {   // cinematic orbit: the camera circles a point at a constant distance (degrees: 0 = in front, looking toward +z)
    const o = b.orbit, k = ease(pr(lt, 0, o.dur || b.move || 3)), a = (lerp(o.from, o.to, k)) * Math.PI / 180, c = o.center;
    const pos = [c[0] + Math.sin(a) * o.r, o.h != null ? lerp(o.h, o.h2 != null ? o.h2 : o.h, k) : c[1], c[2] - Math.cos(a) * o.r];
    return { pos, tgt: [c[0], c[1], c[2]] };
  }
  if (b.camFollow) {   // broadcast camera following the ball of the beat's pass web (smoothed so it glides)
    const it = webCard(b), F = b.camFollow;
    if (it) { const ct = b.start + lt - it.start; let sx = 0, sz = 0; for (let j = 0; j < 8; j++) { const p = webBall(it.obj, ct - j * 0.12).p; sx += p[0]; sz += p[2]; }
      const bx = sx / 8, bz = sz / 8; return { pos: [bx + (F.side || 0), F.h || 9, bz - (F.back || 14)], tgt: [bx, 0.5, bz + (F.ahead || 3)] }; }
  }
  const base = b.camTrack ? trackCam(i, lt) : camBase(i, lt);
  if (!b._follow) return base;
  // hype: once a goal-bound shot is struck, the camera swings after the ball (and creeps toward it), then holds on the net
  const F = b._follow, u = F.slowmo === false ? pr(lt, F.t, F.dur) : ballSlow(pr(lt, F.t, F.dur)), P = F.pts;
  const bw = [0, 1, 2].map(j => (1 - u) ** 2 * P[0][j] + 2 * (1 - u) * u * P[1][j] + u * u * P[2][j]);
  const w = (F.amount || 0.6) * ease(pr(lt, F.t - 0.1, 0.4));
  if (w <= 0) return base;
  const tgt = lerp3(base.tgt, bw, w), d = sub(bw, base.pos);
  return { pos: [base.pos[0] + d[0] * 0.12 * w, base.pos[1] + d[1] * 0.05 * w, base.pos[2] + d[2] * 0.12 * w], tgt };
}
// Where a player on a route (path, optionally pathT) stands at time lt: the same maths as drawPlayers, for cameras that follow him.
function routePos(p, lt) {
  if (p.path && p.pathT) {
    const pts = p.path, T = p.pathT, tt = lt - (p.delay || 0);
    let i = 0; while (i < pts.length - 2 && tt >= T[i + 1]) i++;
    const f = clamp((tt - T[i]) / Math.max(1e-6, T[i + 1] - T[i]), 0, 1);
    return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)];
  }
  if (p.path) {
    const pts = p.path, segs = []; let total = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); total += d; }
    const k = clamp((lt - (p.delay || 0)) / (p.pathDur || 3), 0, 1); let dist = k * total, i = 0;
    while (i < segs.length - 1 && dist > segs[i]) { dist -= segs[i]; i++; }
    const f = segs[i] ? dist / segs[i] : 0;
    return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)];
  }
  return [p.x || 0, p.z || 0];
}
// Beat key "camTrack": {player: index, off: [dx, y, dz] (camera relative to him), tgt: [dx, y, dz] (what it looks at, relative to him), look: [x, y, z] + lookW (0..1, drifts the aim toward that
// point, e.g. the goal), smooth (s), to: {t, dur, off, tgt, lookW} (a smooth swing to a second framing)}: a broadcast chase camera that follows a runner at his own pace and stops when he stops, with the usual handheld sway.
function trackCam(i, lt) {
  const b = S.beats[i], F = b.camTrack, p = (b.playersArr || [])[F.player || 0];
  if (!p) return camBase(i, lt);
  const T = b.start + lt, pt = T - b.playersStart, sm = F.smooth != null ? F.smooth : 0.3;
  let sx = 0, sz = 0; const n = 6;
  for (let j = 0; j < n; j++) { const q = routePos(p, pt - sm * j / (n - 1)); sx += q[0]; sz += q[1]; }
  sx /= n; sz /= n;
  let off = F.off, tg = F.tgt, w = F.lookW || 0, Lk = F.look || [0, 1, 50];
  if (F.to) {   // a smooth swing to a second framing (e.g. from "looking at the goal" to "on the scorer"): no cut, so the shot stays long
    const k = ease(pr(lt, F.to.t || 0, F.to.dur || 0.8));
    off = lerp3(F.off, F.to.off || F.off, k); tg = lerp3(F.tgt, F.to.tgt || F.tgt, k); w = lerp(F.lookW || 0, F.to.lookW != null ? F.to.lookW : (F.lookW || 0), k);
  }
  let pos = [sx + off[0], off[1], sz + off[2]];
  const tgt = [lerp(sx + tg[0], Lk[0], w), tg[1], lerp(sz + tg[2], Lk[2], w)];
  const d = sub(tgt, pos), amp = Math.hypot(d[0], d[1], d[2]) * 0.006 * (b.sway != null ? b.sway : 1);
  pos = [pos[0] + Math.sin(T * 0.45) * amp * 3, pos[1] + Math.sin(T * 0.31 + 1) * amp * 1.5, pos[2]];
  return { pos, tgt };
}
function camBase(i, lt) {
  const b = S.beats[i];
  const to = camPreset(b.camera);
  const from = (i === 0 || b.cut) ? camPreset(b.camFrom || b.camera) : camEnd(i - 1);
  const md = b.move != null ? b.move : Math.min(2.4, b.dur * 0.8);
  const k = b.moveEase === 'linear' ? pr(lt, 0, md) : ease(pr(lt, 0, md));   // linear: tracking a runner at constant speed
  let pos = lerp3(from.pos, to.pos, k);
  const tgt = lerp3(from.tgt, to.tgt, k);
  const dr = (b.drift != null ? b.drift : 0.012) * lt;
  const d = sub(tgt, pos);
  pos = [pos[0] + d[0] * dr, pos[1] + d[1] * dr, pos[2] + d[2] * dr];
  // gentle handheld sway on absolute time, so it stays continuous across beats
  const T = b.start + lt, amp = Math.hypot(d[0], d[1], d[2]) * 0.006 * (b.sway != null ? b.sway : 1);
  pos = [pos[0] + Math.sin(T * 0.45) * amp * 3, pos[1] + Math.sin(T * 0.31 + 1) * amp * 1.5, pos[2]];
  return { pos, tgt };
}
function camEnd(i) { return camInBeat(i, S.beats[i].dur); }

// ---------- 3D drawing ----------
function clipNear(q) {
  const out = [];
  for (let i = 0; i < q.length; i++) {
    const a = q[i], b = q[(i + 1) % q.length];
    const ain = a[2] >= NEAR, bin = b[2] >= NEAR;
    if (ain) out.push(a);
    if (ain !== bin) {
      const t = (NEAR - a[2]) / (b[2] - a[2]);
      out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), NEAR]);
    }
  }
  return out;
}
function fillPoly3(cam, pts, fill) {
  const q = clipNear(pts.map(p => toCam(cam, p)));
  if (q.length < 3) return;
  ctx.beginPath();
  q.forEach((c, i) => { const s = proj(c); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); });
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function line3(cam, a, b, w = 0.13, col = 'rgba(255,255,255,0.9)') {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const n = Math.max(1, Math.ceil(len / 5));
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let p = toCam(cam, lerp3(a, b, i / n)), q = toCam(cam, lerp3(a, b, (i + 1) / n));
    if (p[2] < NEAR && q[2] < NEAR) continue;
    if (p[2] < NEAR) { const t = (NEAR - p[2]) / (q[2] - p[2]); p = [lerp(p[0], q[0], t), lerp(p[1], q[1], t), NEAR]; }
    else if (q[2] < NEAR) { const t = (NEAR - q[2]) / (p[2] - q[2]); q = [lerp(q[0], p[0], t), lerp(q[1], p[1], t), NEAR]; }
    const s1 = proj(p), s2 = proj(q);
    ctx.lineWidth = clamp(FOC * w / ((p[2] + q[2]) / 2), 0.7, 16);
    ctx.beginPath(); ctx.moveTo(s1[0], s1[1]); ctx.lineTo(s2[0], s2[1]); ctx.stroke();
  }
}
function path3(cam, pts, w, col) { for (let i = 0; i < pts.length - 1; i++) line3(cam, pts[i], pts[i + 1], w, col); }
function arcPts(cx, cz, r, a0, a1, n = 40) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); out.push([cx + Math.cos(a) * r, 0, cz + Math.sin(a) * r]); }
  return out;
}

// ---------- stadium world ----------
const worldCache = new Map();
// League Two ground (scene "ground": "small"): four separate low stands with roofs, an open terrace behind the far goal,
// gaps at the corners, floodlight pylons and advertising boards. City's fall made visible.
function buildSmallGround(scene, key) {
  const R = rng(scene.seed || 7), crowd = scene.crowd || ['#6cabdd', '#ffffff'];
  const dens = scene.density != null ? scene.density : 0.62;
  const segs = [];
  // [start, end] along the stand, inner offset, outward direction, depth, rise, roofed
  const stands = [
    { a: [-37, 0, -42], b: [-37, 0, 42], n: [-1, 0], D: 9, h1: 6.5, roof: true },     // left main stand
    { a: [37, 0, 42], b: [37, 0, -42], n: [1, 0], D: 7, h1: 5, roof: true },            // right stand (smaller)
    { a: [-28, 0, 57], b: [28, 0, 57], n: [0, 1], D: 8, h1: 4.5, roof: false, terrace: true }, // open terrace behind the far goal
    { a: [28, 0, -57], b: [-28, 0, -57], n: [0, -1], D: 7, h1: 5.5, roof: true },
  ];
  for (const st of stands) {
    const len = Math.hypot(st.b[0] - st.a[0], st.b[2] - st.a[2]), k = Math.round(len / 5);
    for (let i = 0; i < k; i++) {
      const p0 = lerp3(st.a, st.b, i / k), p1 = lerp3(st.a, st.b, (i + 1) / k);
      const in0 = [p0[0], 0.6, p0[2]], in1 = [p1[0], 0.6, p1[2]];
      const out0 = [p0[0] + st.n[0] * st.D, st.h1, p0[2] + st.n[1] * st.D], out1 = [p1[0] + st.n[0] * st.D, st.h1, p1[2] + st.n[1] * st.D];
      const dots = [], rows = st.terrace ? 12 : 10, cols = 7;
      for (let r = rows - 1; r >= 0; r--) {
        const v = (r + 0.5) / rows, A = lerp3(in0, out0, v), B = lerp3(in1, out1, v);
        for (let c = 0; c < cols; c++) {
          if (R() > (st.terrace ? dens + 0.2 : dens)) continue;
          const P = lerp3(A, B, (c + 0.3 + R() * 0.4) / cols); P[1] += st.terrace ? 0.55 : 0.35;
          const roll = R(), col = roll < 0.06 ? '#e9ecf2' : roll < 0.12 ? '#59627a' : crowd[Math.floor(R() * crowd.length)];
          dots.push({ p: P, col, fl: R() < 0.02 ? R() * 6.28 : -1, sz: 0.5 + R() * 0.25 });
        }
      }
      const mid = lerp3(lerp3(in0, in1, 0.5), lerp3(out0, out1, 0.5), 0.5);
      const seg = { quad: [in0, in1, out1, out0], dots, mid, top: [out0, out1], light: false };
      if (st.roof) {   // a flat roof on posts, sloping slightly toward the pitch
        const f0 = [p0[0] - st.n[0] * 0.5, st.h1 + 2.2, p0[2] - st.n[1] * 0.5], f1 = [p1[0] - st.n[0] * 0.5, st.h1 + 2.2, p1[2] - st.n[1] * 0.5];
        seg.roof = [f0, f1, [out1[0], st.h1 + 3.2, out1[2]], [out0[0], st.h1 + 3.2, out0[2]]];
        seg.post = [[p0[0] - st.n[0] * 0.4, 0, p0[2] - st.n[1] * 0.4], f0];
      }
      if (st.terrace) seg.barriers = [0.3, 0.6].map(v => [lerp3(in0, out0, v), lerp3(in1, out1, v)]);
      segs.push(seg);
    }
  }
  const pylons = [[-39, -56], [39, -56], [-39, 56], [39, 56]].map(([x, z]) => ({ base: [x, 0, z], top: [x, 24, z] }));
  const boards = [];
  const bcol = scene.boards || ['#1c3d7a', '#e9b949', '#c8102e', '#ffffff', '#2e7d32'];
  for (const sx of [-1, 1]) for (let z = -48; z < 48; z += 6) boards.push({ a: [sx * 35.6, 0, z], b: [sx * 35.6, 0, z + 5.6], col: bcol[((z + 48) / 6 + (sx > 0 ? 2 : 0)) % bcol.length] });
  for (const sz of [-1, 1]) for (let x = -24; x < 24; x += 6) boards.push({ a: [x, 0, sz * 54.5], b: [x + 5.6, 0, sz * 54.5], col: bcol[((x + 24) / 6 + (sz > 0 ? 1 : 3)) % bcol.length] });
  const houses = [];   // a ring of terraced houses and trees behind the stands (small-town skyline)
  for (let i = 0; i < 70; i++) {
    const th = i / 70 * Math.PI * 2 + R() * 0.03, rr = 82 + R() * 18, cx = Math.cos(th) * rr * 0.75, cz = Math.sin(th) * rr;
    const tx = -Math.sin(th), tz = Math.cos(th) * 0.75, wdt = 7 + R() * 5, ht = 6 + R() * 5;
    houses.push({ a: [cx - tx * wdt / 2, 0, cz - tz * wdt / 2], b: [cx + tx * wdt / 2, 0, cz + tz * wdt / 2], h: ht, tree: R() < 0.25, chim: R() < 0.6, lit: [R(), R(), R()] });
  }
  const w = { segs, small: true, pylons, boards, houses };
  worldCache.set(key, w);
  return w;
}
function buildWorld(scene) {
  const key = JSON.stringify(scene);
  if (worldCache.has(key)) return worldCache.get(key);
  if (scene.ground === 'small') return buildSmallGround(scene, key);
  const R = rng(scene.seed || 7);
  const crowd = scene.crowd || ['#2b4bbf', '#ffffff'];
  const N = 168, a = 41, b = 59.5, n = 4, D = 34, h0 = 1.2, h1 = 27;
  const ring = [];
  for (let i = 0; i < N; i++) {
    const th = i / N * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
    const x = a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
    const z = b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
    let nx = Math.sign(x) * Math.pow(Math.abs(x) / a, n - 1) / a;
    let nz = Math.sign(z) * Math.pow(Math.abs(z) / b, n - 1) / b;
    const l = Math.hypot(nx, nz) || 1;
    ring.push({ x, z, nx: nx / l, nz: nz / l });
  }
  const segs = [];
  for (let i = 0; i < N; i++) {
    const p = ring[i], q = ring[(i + 1) % N];
    const in0 = [p.x, h0, p.z], in1 = [q.x, h0, q.z];
    const out0 = [p.x + p.nx * D, h1, p.z + p.nz * D], out1 = [q.x + q.nx * D, h1, q.z + q.nz * D];
    const dots = [];
    const rows = 30, len = Math.hypot(q.x - p.x, q.z - p.z), cols = Math.max(1, Math.round(len / 0.8));
    for (let r = rows - 1; r >= 0; r--) {
      const v = (r + 0.5) / rows;
      const A = lerp3(in0, out0, v), B = lerp3(in1, out1, v);
      for (let c = 0; c < cols; c++) {
        if (R() < 0.16) continue;
        const P = lerp3(A, B, (c + 0.3 + R() * 0.4) / cols);
        P[1] += 0.35;
        const roll = R();
        const col = roll < 0.05 ? '#e9ecf2' : roll < 0.1 ? '#59627a' : crowd[Math.floor(R() * crowd.length)];
        dots.push({ p: P, col, fl: R() < 0.025 ? R() * 6.28 : -1, sz: 0.5 + R() * 0.25 });
      }
    }
    const mid = lerp3(lerp3(in0, in1, 0.5), lerp3(out0, out1, 0.5), 0.5);
    segs.push({ quad: [in0, in1, out1, out0], dots, mid, top: [out0, out1], light: i % 8 === 0 });
  }
  const w = { segs };
  worldCache.set(key, w);
  return w;
}

function drawSky(scene) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#07090e');
  g.addColorStop(0.42, '#121722');
  g.addColorStop(1, '#1b2231');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function drawPitch(cam, scene) {
  const g1 = scene.grass1 || '#3c8a3d', g2 = scene.grass2 || '#469a45';
  fillPoly3(cam, [[-400, 0, -400], [400, 0, -400], [400, 0, 400], [-400, 0, 400]], '#0f131b');
  fillPoly3(cam, [[-46, 0, -64], [46, 0, -64], [46, 0, 64], [-46, 0, 64]], '#2c6a2f');
  for (let k = 0; k < 18; k++) {
    const z0 = -58.5 + k * 6.5;
    fillPoly3(cam, [[-40, 0, z0], [40, 0, z0], [40, 0, z0 + 6.5], [-40, 0, z0 + 6.5]], k % 2 ? g1 : g2);
  }
  const L = 'rgba(255,255,255,0.9)', w = 0.14;
  path3(cam, [[-34, 0, -52.5], [34, 0, -52.5], [34, 0, 52.5], [-34, 0, 52.5], [-34, 0, -52.5]], w, L);
  line3(cam, [-34, 0, 0], [34, 0, 0], w, L);
  path3(cam, arcPts(0, 0, 9.15, 0, Math.PI * 2, 48), w, L);
  for (const s of [-1, 1]) {
    const e = 52.5 * s;
    path3(cam, [[-20.16, 0, e], [-20.16, 0, e - 16.5 * s], [20.16, 0, e - 16.5 * s], [20.16, 0, e]], w, L);
    path3(cam, [[-9.16, 0, e], [-9.16, 0, e - 5.5 * s], [9.16, 0, e - 5.5 * s], [9.16, 0, e]], w, L);
    const spot = e - 11 * s, ang = Math.acos(5.5 / 9.15);
    const base = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    path3(cam, arcPts(0, spot, 9.15, base - ang, base + ang, 20), w, L);
  }
}
// Goals are drawn after the stands, so the stand behind never paints over the crossbar.
function netBulge(x, y, side) {
  let b = 0;
  for (const g of S.goals || []) {
    if (Math.sign(g.p[2]) !== side) continue;
    const dt = S.t - g.t;
    if (dt < 0 || dt > 1.6) continue;
    const amp = 0.9 * Math.exp(-dt * 3) * (1 + 0.25 * Math.sin(dt * 18));
    b += amp * Math.exp(-((x - g.p[0]) ** 2 + (y - g.p[1]) ** 2) / 1.6);
  }
  return b;
}
function crowdJump() {
  let j = 0;
  for (const g of S.goals || []) { const dt = S.t - g.t; if (dt > 0 && dt < 3) j = Math.max(j, Math.min(1, dt * 4) * (1 - dt / 3)); }
  return j;
}
function drawGoals(cam) {
  for (const s of [-1, 1]) {
    const e = 52.5 * s, gz = e + 2.0 * s, net = 'rgba(255,255,255,0.42)';
    const bz = (x, y) => gz + s * netBulge(x, y, s);
    fillPoly3(cam, [[-3.66, 0, e], [-3.66, 2.44, e], [-3.66, 2.1, gz], [-3.66, 0, gz]], 'rgba(255,255,255,0.06)');
    fillPoly3(cam, [[3.66, 0, e], [3.66, 2.44, e], [3.66, 2.1, gz], [3.66, 0, gz]], 'rgba(255,255,255,0.06)');
    fillPoly3(cam, [[-3.66, 2.1, gz], [3.66, 2.1, gz], [3.66, 0, gz], [-3.66, 0, gz]], 'rgba(255,255,255,0.08)');
    for (let x = -3.66; x <= 3.67; x += 0.61) {
      const pts = [[x, 2.44, e]];
      for (let y = 2.1; y >= -0.01; y -= 0.3) pts.push([x, Math.max(0, y), bz(x, y)]);
      path3(cam, pts, 0.025, net);
    }
    for (let y = 0.3; y < 2.2; y += 0.3) {
      const pts = [];
      for (let x = -3.66; x <= 3.67; x += 0.61) pts.push([x, y, bz(x, y)]);
      path3(cam, pts, 0.025, net);
      path3(cam, [[-3.66, y * 1.16, e], [-3.66, y, gz]], 0.025, net);
      path3(cam, [[3.66, y * 1.16, e], [3.66, y, gz]], 0.025, net);
    }
    for (let z = 0.5; z < 2.0; z += 0.5) path3(cam, [[-3.66, 2.44 - z * 0.17, e + z * s], [3.66, 2.44 - z * 0.17, e + z * s]], 0.025, net);
    path3(cam, [[-3.66, 0, e], [-3.66, 2.44, e], [3.66, 2.44, e], [3.66, 0, e]], 0.17, '#ffffff');
  }
}

function drawStadium(cam, t, world) {
  const jump = crowdJump();
  if (world.small) {   // skyline behind the stands, then advertising boards (they sit in front of the stands)
    for (const hs of world.houses) {
      const a = hs.a, b = hs.b, m = lerp3(a, b, 0.5);
      if (toCam(cam, m)[2] < NEAR) continue;
      if (hs.tree) { const q = toCam(cam, [m[0], hs.h * 0.8, m[2]]); if (q[2] > NEAR) { const sp = proj(q), r = FOC * hs.h * 0.45 / q[2]; ctx.fillStyle = '#141b19'; ctx.beginPath(); ctx.ellipse(sp[0], sp[1], r * 0.9, r, 0, 0, 7); ctx.fill(); } continue; }
      fillPoly3(cam, [a, b, [b[0], hs.h, b[2]], [a[0], hs.h, a[2]]], '#171c27');
      fillPoly3(cam, [[a[0], hs.h, a[2]], [b[0], hs.h, b[2]], [m[0], hs.h + 2.6, m[2]]], '#1d2330');
      if (hs.chim) line3(cam, [m[0] + (b[0] - a[0]) * 0.25, hs.h + 0.8, m[2] + (b[2] - a[2]) * 0.25], [m[0] + (b[0] - a[0]) * 0.25, hs.h + 3.2, m[2] + (b[2] - a[2]) * 0.25], 0.7, '#1d2330');
      hs.lit.forEach((v, k) => { if (v < 0.45) { const P = lerp3(a, b, 0.2 + k * 0.3); const q = toCam(cam, [P[0], hs.h * 0.55, P[2]]); if (q[2] > NEAR) { const sp = proj(q), r = Math.max(1, FOC * 0.6 / q[2]); ctx.fillStyle = 'rgba(255,214,140,0.75)'; ctx.fillRect(sp[0] - r, sp[1] - r, r * 2, r * 1.6); } } });
    }
    for (const bd of world.boards) {
      const a = bd.a, b = bd.b;
      fillPoly3(cam, [a, b, [b[0], 0.9, b[2]], [a[0], 0.9, a[2]]], bd.col);
      line3(cam, [a[0], 0.9, a[2]], [b[0], 0.9, b[2]], 0.06, 'rgba(255,255,255,0.35)');
    }
  }
  const segs = world.segs.map(s => ({ s, d: toCam(cam, s.mid)[2] })).filter(o => o.d > -45).sort((a, b) => b.d - a.d);
  for (const { s } of segs) {
    fillPoly3(cam, s.quad, '#1a1f2c');
    for (const d of s.dots) {
      const q = toCam(cam, d.p);
      if (q[2] < NEAR) continue;
      const sp = proj(q);
      if (sp[0] < -12 || sp[0] > W + 12 || sp[1] < -12 || sp[1] > H + 12) continue;
      const w = clamp(FOC * d.sz / q[2], 1.1, 9);
      let col = d.col;
      if (d.fl >= 0 && Math.pow(Math.max(0, Math.sin(t * 2.3 + d.fl)), 40) > 0.3) col = '#ffffff';
      if (jump > 0) sp[1] -= jump * w * 1.6 * Math.abs(Math.sin(t * 9 + d.sz * 40));
      ctx.fillStyle = col;
      ctx.fillRect(sp[0] - w / 2, sp[1] - w * 1.3, w, Math.max(w * 1.3, 1.1));
    }
    line3(cam, s.quad[0], s.quad[1], 0.35, 'rgba(255,255,255,0.45)');
    if (s.barriers) for (const [a, b] of s.barriers) line3(cam, [a[0], a[1] + 1.0, a[2]], [b[0], b[1] + 1.0, b[2]], 0.08, 'rgba(200,205,215,0.7)');
    if (s.roof) { fillPoly3(cam, s.roof, '#262c38'); line3(cam, s.roof[0], s.roof[1], 0.25, '#3a4252'); line3(cam, s.post[0], s.post[1], 0.18, '#3a4252'); }
    else line3(cam, s.top[0], s.top[1], world.small ? 0.4 : 1.2, '#0b0e15');
  }
  if (world.small) {   // floodlight pylons in the corners
    for (const py of world.pylons) {
      line3(cam, py.base, py.top, 0.45, '#2b313d');
      const q = toCam(cam, py.top); if (q[2] < NEAR) continue;
      const sp = proj(q), r = clamp(FOC * 1.6 / q[2], 3, 40);
      ctx.fillStyle = '#3a4252'; ctx.fillRect(sp[0] - r * 1.3, sp[1] - r * 0.9, r * 2.6, r * 1.6);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(sp[0], sp[1], 0, sp[0], sp[1], r * 5);
      g.addColorStop(0, 'rgba(255,255,240,0.9)'); g.addColorStop(0.15, 'rgba(255,255,230,0.35)'); g.addColorStop(1, 'rgba(255,255,230,0)');
      ctx.fillStyle = g; ctx.fillRect(sp[0] - r * 5, sp[1] - r * 5, r * 10, r * 10);
      ctx.fillStyle = 'rgba(255,255,245,0.95)';
      for (let i = -1; i <= 1; i++) for (let j = 0; j < 2; j++) { ctx.beginPath(); ctx.arc(sp[0] + i * r * 0.8, sp[1] - r * 0.35 + j * r * 0.7, r * 0.28, 0, 7); ctx.fill(); }
      ctx.restore();
    }
    return;
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const s of world.segs) {
    if (!s.light) continue;
    const q = toCam(cam, [s.top[0][0], s.top[0][1] + 1.5, s.top[0][2]]);
    if (q[2] < NEAR) continue;
    const sp = proj(q), r = clamp(FOC * 3.2 / q[2], 3, 55);
    const g = ctx.createRadialGradient(sp[0], sp[1], 0, sp[0], sp[1], r * 4);
    g.addColorStop(0, 'rgba(255,255,240,0.85)');
    g.addColorStop(0.15, 'rgba(255,255,230,0.35)');
    g.addColorStop(1, 'rgba(255,255,230,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sp[0] - r * 4, sp[1] - r * 4, r * 8, r * 8);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(sp[0], sp[1], r * 0.3, 0, 7); ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawStudio(t, scene) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a0c12');
  g.addColorStop(1, '#161b26');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= W; x += 90) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const s = ctx.createRadialGradient(W / 2, H * 0.55, 0, W / 2, H * 0.55, W * 0.8);
  s.addColorStop(0, rgba(scene.glow || S.accent, 0.12));
  s.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = s;
  ctx.fillRect(0, 0, W, H);
}

// ---------- theatre stage ----------
const FLOOR_Y = 1300;
function stageCamAt(i, lt) {
  const b = S.beats[i];
  const to = b.zoom != null ? b.zoom : 1;
  const from = (i === 0 || b.cut) ? (b.zoomFrom != null ? b.zoomFrom : to) : stageCamAt(i - 1, S.beats[i - 1].dur);
  const md = b.move != null ? b.move : Math.min(2.4, b.dur * 0.8);
  return lerp(from, to, ease(pr(lt, 0, md))) * (1 + 0.006 * lt);
}
function railY(k, x) { const d = (x - W / 2) / (W / 2); return [610, 800, 975][k] + 30 * d * d; }
const stageCache = new Map();
function buildStage(scene) {
  const key = JSON.stringify(scene);
  if (stageCache.has(key)) return stageCache.get(key);
  const R = rng(scene.seed || 9);
  const pal = scene.crowd || ['#6b2a2e', '#8a3a35', '#4a1c20', '#b9935a', '#d8c3a0', '#3a1518'];
  const dots = [];
  const bands = [[() => 430, x => railY(0, x) - 14, 12], [x => railY(0, x) + 24, x => railY(1, x) - 14, 13],
    [x => railY(1, x) + 24, x => railY(2, x) - 14, 14], [x => railY(2, x) + 26, () => FLOOR_Y - 24, 17]];
  for (const [ya, yb, st] of bands) {
    for (let x = 120; x < W - 120; x += st * 0.95) {
      for (let y = ya(x); y < yb(x); y += st) {
        if (R() < 0.12) continue;
        dots.push({ x: x + R() * 4, y: y + R() * 3, c: pal[Math.floor(R() * pal.length)], s: st * (0.4 + R() * 0.15), fl: R() < 0.02 ? R() * 6.28 : -1 });
      }
    }
  }
  const st = { dots };
  stageCache.set(key, st);
  return st;
}
function goldGrad(x0, x1) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, '#8a5c10'); g.addColorStop(0.45, '#ffe9a8'); g.addColorStop(0.6, '#f1c453'); g.addColorStop(1, '#8a5c10');
  return g;
}
function stagePlayers(lt, players) {
  return players.map(p => {
    let a = 1, dy = 0, walk = 0;
    if (p.enter === 'fade' || p.enter === 'walk') {
      const k = pr(lt, p.delay || 0, p.enter === 'walk' ? 1.4 : 0.6);
      a = eOut(k); dy = (1 - eOut(k)) * -40; walk = p.enter === 'walk' && k < 1 ? 1 : 0;
    }
    if (p.exitAt != null) a *= 1 - pr(lt, p.exitAt, 0.5);
    const sc = p.scale || 1;
    return { p, a, walk, x: (p.sx != null ? p.sx : 0.5) * W, y: (p.sy || 1610) + dy, u: 440 * sc };
  }).sort((m, n) => m.y - n.y);
}
function drawStage(t, b, zoom, plt) {
  const st = buildStage(b.sceneObj);
  ctx.save();
  ctx.translate(W / 2 + Math.sin(t * 0.4) * 6, 1250 + Math.sin(t * 0.27) * 4); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -1250);
  let g = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  g.addColorStop(0, '#12070a'); g.addColorStop(1, '#2a1013');
  ctx.fillStyle = g; ctx.fillRect(-300, -300, W + 600, FLOOR_Y + 300);
  for (const d of st.dots) {
    ctx.fillStyle = d.fl >= 0 && Math.pow(Math.max(0, Math.sin(t * 2.1 + d.fl)), 40) > 0.3 ? '#fff6dc' : d.c;
    ctx.fillRect(d.x - d.s / 2, d.y - d.s * 1.2, d.s, d.s * 1.2);
  }
  for (let k = 0; k < 3; k++) {
    const path = dy => { ctx.beginPath(); for (let x = -300; x <= W + 300; x += 20) { const y = railY(k, x) + dy; x === -300 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } };
    path(14); ctx.lineWidth = 24; ctx.strokeStyle = '#2b0f12'; ctx.stroke();
    path(0); ctx.lineWidth = 9; ctx.strokeStyle = goldGrad(0, W); ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    for (let x = 30; x < W; x += 38) {
      const y = railY(k, x) + 15, gl = ctx.createRadialGradient(x, y, 0, x, y, 9);
      gl.addColorStop(0, 'rgba(255,230,170,0.9)'); gl.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = gl; ctx.fillRect(x - 9, y - 9, 18, 18);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  g = ctx.createLinearGradient(0, FLOOR_Y, 0, H);
  g.addColorStop(0, '#4a2a16'); g.addColorStop(1, '#1c0f07');
  ctx.fillStyle = g; ctx.fillRect(-300, FLOOR_Y, W + 600, H - FLOOR_Y + 400);
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2;
  for (let i = -16; i <= 16; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 24, FLOOR_Y); ctx.lineTo(W / 2 + i * 150, H + 300); ctx.stroke(); }
  ctx.fillStyle = goldGrad(0, W); ctx.fillRect(-300, FLOOR_Y - 5, W + 600, 7);

  const ps = stagePlayers(plt, b.playersArr);
  for (const o of ps) S.anchors[b.playersArr.indexOf(o.p)] = { x: o.x, y: o.y, u: o.u };
  drawUnderPens();
  ctx.globalCompositeOperation = 'lighter';
  for (const o of ps) {
    if (o.p.ghost || o.p.spot === false) continue;
    const a = o.a * (b.spotDim != null ? b.spotDim : 1);
    const topX = o.x * 0.7 + W / 2 * 0.3;
    g = ctx.createLinearGradient(0, -100, 0, o.y);
    g.addColorStop(0, `rgba(255,236,190,${0.02 * a})`); g.addColorStop(1, `rgba(255,226,170,${0.2 * a})`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(topX - 30, -100); ctx.lineTo(topX + 30, -100); ctx.lineTo(o.x + 230, o.y); ctx.lineTo(o.x - 230, o.y); ctx.closePath(); ctx.fill();
    g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, 240);
    g.addColorStop(0, `rgba(255,225,160,${0.5 * a})`); g.addColorStop(1, 'rgba(255,225,160,0)');
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(1, 0.22); ctx.translate(-o.x, -o.y);
    ctx.fillStyle = g; ctx.fillRect(o.x - 240, o.y - 240, 480, 480);
    ctx.restore();
    const R = rng(Math.round(o.x));
    for (let i = 0; i < 36; i++) {
      const f = R(), yy = lerp(0, o.y - 40, (R() + t * 0.02 * (0.5 + R())) % 1);
      const half = lerp(30, 230, yy / o.y), xx = lerp(topX, o.x, yy / o.y) + (f - 0.5) * 2 * half * 0.8 + Math.sin(t + i) * 8;
      ctx.fillStyle = `rgba(255,240,210,${0.5 * a})`; ctx.fillRect(xx, yy, 2.5, 2.5);
    }
  }
  ctx.globalCompositeOperation = 'source-over';
  for (const o of ps) {
    drawPlayer(o.x, o.y, o.u, o.p, plt, o.walk, o.a);
    const T = ctx.getTransform();   // store where he really is on screen (the stage is zoomed), so pinned cards (crown, pen) land on him
    S.anchors[b.playersArr.indexOf(o.p)] = { x: T.a * o.x + T.c * o.y + T.e, y: T.b * o.x + T.d * o.y + T.f, u: o.u * T.a };
  }

  if (S.auditList) { const T = ctx.getTransform(); S.auditEdges = [T.a * 148 + T.e, T.a * (W - 148) + T.e]; }   // drapes hide player labels behind them (layout check)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = side < 0 ? -80 + i * 38 : W + 80 - (i + 1) * 38;
      g = ctx.createLinearGradient(x, 0, x + 38, 0);
      g.addColorStop(0, '#3e070c'); g.addColorStop(0.5, '#a3162a'); g.addColorStop(1, '#3e070c');
      ctx.fillStyle = g; ctx.fillRect(x, -300, 39, H + 600);
    }
  }
  ctx.fillStyle = '#5a0a12'; ctx.fillRect(-300, -300, W + 600, 380);
  for (let x = -60; x < W + 60; x += 120) {
    ctx.beginPath(); ctx.ellipse(x + 60, 80, 62, 70, 0, 0, Math.PI); ctx.fillStyle = '#7a0f1c'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = goldGrad(x, x + 120); ctx.stroke();
  }
  ctx.restore();
}

// ---------- commentary booth ----------
// A broadcast booth high in the stand: blurred stadium through the window, desk, monitors, ON AIR light.
function drawBooth(t, b, plt) {
  const scene = b.sceneObj;
  const cam = mkCam([Math.sin(t * 0.3) * 1.5, 24, -78 + t * 0.05], [0, 0, 18]);
  drawSky(scene); drawPitch(cam, scene); drawStadium(cam, t, b.world); drawGoals(cam);
  bgx.clearRect(0, 0, W / Q, H / Q); bgx.filter = 'blur(2px)'; bgx.drawImage(cv, 0, 0, W / Q, H / Q); bgx.filter = 'none';
  ctx.save(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bgc, 0, 0, W, H); ctx.restore();
  ctx.fillStyle = 'rgba(10,12,18,0.25)'; ctx.fillRect(0, 0, W, H);
  const sh = ctx.createLinearGradient(0, 300, W, 1100);
  sh.addColorStop(0.35, 'rgba(255,255,255,0)'); sh.addColorStop(0.42, 'rgba(255,255,255,0.07)'); sh.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh; ctx.fillRect(0, 0, W, H);
  // window frame + wall
  ctx.fillStyle = '#14161c';
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(70, 560, W - 140, 760); ctx.fill('evenodd');
  ctx.fillRect(W / 2 - 9, 560, 18, 760);
  ctx.fillStyle = 'rgba(255,255,255,0.06)'; ctx.fillRect(70, 560, W - 140, 4);
  // ON AIR light
  const on = 0.75 + 0.25 * Math.sin(t * 3);
  ctx.save(); rrect(W - 330, 600, 220, 64, 12); ctx.fillStyle = `rgba(200,20,30,${on})`; ctx.shadowColor = '#ff2a3a'; ctx.shadowBlur = 30 * on; ctx.fill(); ctx.restore();
  font(800, 34, 'Inter', '4px'); ctx.fillStyle = '#ffe8e8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ON AIR', W - 220, 633);
  // commentator(s) behind the desk
  drawUnderPens();
  for (const [k, p] of b.playersArr.entries()) {
    const x = (p.sx != null ? p.sx : 0.5) * W, y = 1880, u = 980 * (p.scale || 1);
    drawPlayer(x, y, u, p, plt, 0, 1);
    S.anchors[k] = { x, y, u };
  }
  // desk
  let g = ctx.createLinearGradient(0, 1430, 0, 1500); g.addColorStop(0, '#3a3d46'); g.addColorStop(1, '#23252c');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-40, 1500); ctx.lineTo(110, 1430); ctx.lineTo(W - 110, 1430); ctx.lineTo(W + 40, 1500); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#17181d'; ctx.fillRect(0, 1500, W, H - 1500);
  const lamp = ctx.createRadialGradient(W / 2, 1460, 0, W / 2, 1460, 520); lamp.addColorStop(0, 'rgba(255,214,150,0.18)'); lamp.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = lamp; ctx.fillRect(0, 1100, W, 820);
  // monitors
  for (const [mx, lines] of [[90, scene.screenLeft || ['BRA 0–2 GER', "23'"]], [W - 370, scene.screenRight || ['LIVE', 'WORLD CUP · SEMI-FINAL']]]) {
    rrect(mx, 1250, 280, 180, 10); ctx.fillStyle = '#0d0e12'; ctx.fill();
    const sg = ctx.createLinearGradient(0, 1262, 0, 1418); sg.addColorStop(0, '#1d3b66'); sg.addColorStop(1, '#0f1d33');
    ctx.fillStyle = sg; ctx.fillRect(mx + 12, 1262, 256, 156);
    ctx.fillStyle = '#e8f1ff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fit = (txt, w, sz, fam, ls) => { let z = sz; do { font(fam === 'Mono' ? 600 : 800, z, fam, ls); z -= 1; } while (ctx.measureText(txt).width > w && z > 10); };
    fit(lines[0], 230, 40, 'Inter', '0px'); ctx.fillText(lines[0], mx + 140, 1322);
    fit(lines[1], 232, 20, 'Mono', '2px'); ctx.fillStyle = '#9fb7d8'; ctx.fillText(lines[1], mx + 140, 1378);
    ctx.fillStyle = '#0d0e12'; ctx.fillRect(mx + 125, 1430, 30, 14);
  }
}

// ---------- players ----------
function drawTrophy(x, y, u) {
  const w = u * 0.2;
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, '#9aa1ab'); g.addColorStop(0.45, '#f4f6f8'); g.addColorStop(1, '#7c838e');
  ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = u * 0.018;
  ctx.beginPath(); ctx.arc(x - w * 0.55, y - w * 0.55, w * 0.22, Math.PI * 0.4, Math.PI * 1.6); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w * 0.55, y - w * 0.55, w * 0.22, -Math.PI * 0.6, Math.PI * 0.6); ctx.stroke();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y - w * 1.0);
  for (let i = 0; i <= 6; i++) ctx.lineTo(x - w / 2 + w * i / 6, y - w * (i % 2 ? 1.12 : 1.0));
  ctx.quadraticCurveTo(x + w / 2, y - w * 0.15, x + w * 0.08, y - w * 0.05);
  ctx.lineTo(x + w * 0.08, y + w * 0.25); ctx.lineTo(x - w * 0.08, y + w * 0.25); ctx.lineTo(x - w * 0.08, y - w * 0.05);
  ctx.quadraticCurveTo(x - w / 2, y - w * 0.15, x - w / 2, y - w * 1.0);
  ctx.fill();
  ctx.fillStyle = '#6e1f2a';
  ctx.fillRect(x - w * 0.32, y + w * 0.25, w * 0.64, w * 0.32);
}


// ---------- animated rig: jointed players with actions ----------
// Pose angles: 0 = limb points straight down, positive = towards screen-right. Legs are [angle, fold] where fold (0..1)
// bends the knee back (foot lifts behind, seen from behind). Arms are [angle, elbow bend]. hy = hip lift (u), px = shift (u),
// rot = whole-body rotation around the hip, lean = torso lean.
const P0 = { rot: 0, px: 0, hy: 0, lean: 0, armsFront: 0, L: [-0.06, 0], R: [0.06, 0], AL: [-0.16, 0.25], AR: [0.16, 0.25] };
const READY = { L: [-0.22, 0.28], R: [0.22, 0.28], AL: [-0.55, 1.6], AR: [0.55, 1.6], hy: 0.06 };   // a keeper's stance: knees bent, hands up and out
const LYING = { L: [-0.05, 0.3], R: [0.3, 0.5], AL: [Math.PI - 0.4, 0.2], AR: [Math.PI + 0.1, 0.2], hy: 0.38, rot: 1.56, px: 0.88 };   // where a dive ends
const ACTIONS = {
  kick: { dur: 1.0, contact: 0.42, keys: [
    [0.0, { L: [-0.06, 0], R: [0.06, 0], AL: [-0.25, 0.3], AR: [0.25, 0.3] }],
    [0.25, { L: [-0.04, 0], R: [0.38, 0.95], AL: [-0.95, 0.2], AR: [0.55, 0.45], lean: 0.12, hy: 0.01 }],
    [0.42, { L: [-0.04, 0.05], R: [-0.35, 0.05], AL: [-1.15, 0.1], AR: [0.9, 0.3], lean: -0.08 }],
    [0.62, { L: [-0.02, 0.12], R: [-0.95, 0.15], AL: [-1.3, 0.05], AR: [1.05, 0.2], lean: -0.18, hy: -0.035 }],
    [1.0, { L: [-0.06, 0], R: [-0.08, 0.05], AL: [-0.3, 0.3], AR: [0.3, 0.3], lean: -0.04 }]] },
  dive: { dur: 0.95, hold: true, stay: true, keys: [   // a keeper's dive: loads onto the push-off leg, drives, stretches out flat, lands (smooth spline between the keys)
    [0.0, READY],
    [0.14, { L: [-0.3, 0.4], R: [0.4, 0.55], AL: [-0.95, 0.7], AR: [0.55, 0.7], hy: 0.1, lean: 0.1, rot: 0.08, px: 0.04 }],
    [0.3, { L: [-0.12, 0.45], R: [0.85, 0.0], AL: [Math.PI - 1.1, 0.3], AR: [Math.PI - 0.35, 0.1], hy: -0.06, lean: 0.12, rot: 0.55, px: 0.26 }],
    [0.5, { L: [-0.2, 0.18], R: [0.45, 0.3], AL: [Math.PI - 0.12, 0.0], AR: [Math.PI + 0.12, 0.0], hy: -0.26, rot: 1.3, px: 0.6 }],
    [0.74, { L: [-0.1, 0.2], R: [0.35, 0.4], AL: [Math.PI - 0.15, 0.0], AR: [Math.PI + 0.15, 0.0], hy: -0.04, rot: 1.5, px: 0.8 }],
    [1.0, LYING]] },
  lunge: { dur: 0.6, keys: [   // a quick reaching step toward the ball (not a full dive), then back up
    [0.0, READY],
    [0.3, { L: [-0.15, 0.2], R: [0.55, 0.15], AL: [Math.PI - 0.9, 0.3], AR: [Math.PI - 0.3, 0.1], hy: 0.02, lean: 0.14, rot: 0.45, px: 0.22 }],
    [0.55, { L: [-0.12, 0.2], R: [0.5, 0.2], AL: [Math.PI - 0.35, 0.1], AR: [Math.PI + 0.05, 0.0], hy: -0.04, lean: 0.12, rot: 0.7, px: 0.38 }],
    [1.0, { L: [-0.2, 0.3], R: [0.3, 0.3], AL: [-0.9, 0.6], AR: [0.6, 0.6], hy: 0.04, lean: 0.06, rot: 0.2, px: 0.16 }]] },
  getup: { dur: 1.1, stay: true, keys: [   // from lying after a dive: pushes up on a hand, scrambles to his feet, back in the ready stance where he landed
    [0.0, LYING],
    [0.35, { L: [-0.1, 0.5], R: [0.4, 0.7], AL: [0.9, 0.5], AR: [0.5, 0.9], hy: 0.26, rot: 1.05, px: 0.78, lean: 0.12 }],
    [0.7, { L: [-0.2, 0.4], R: [0.3, 0.5], AL: [-0.6, 1.2], AR: [0.6, 1.2], hy: 0.1, rot: 0.35, px: 0.66 }],
    [1.0, { L: [-0.22, 0.28], R: [0.22, 0.28], AL: [-0.55, 1.6], AR: [0.55, 1.6], hy: 0.06, rot: 0, px: 0.6 }]] },
  block: { dur: 0.7, keys: [   // an outfield defender's block: stays upright and sticks a leg out (never a goalkeeper-style dive)
    [0.0, { L: [-0.12, 0.2], R: [0.12, 0.2], AL: [-0.5, 0.4], AR: [0.5, 0.4], hy: 0.03 }],
    [0.35, { L: [-0.16, 0.12], R: [1.0, 0.02], AL: [-0.95, 0.25], AR: [0.75, 0.3], lean: -0.14, px: 0.1, hy: 0.05 }],
    [0.7, { L: [-0.16, 0.12], R: [1.05, 0.0], AL: [-1.0, 0.25], AR: [0.8, 0.3], lean: -0.16, px: 0.12, hy: 0.05 }],
    [1.0, { L: [-0.1, 0.05], R: [0.3, 0.1], AL: [-0.4, 0.3], AR: [0.4, 0.3], lean: -0.04, px: 0.06 }]] },
  fall: { dur: 0.8, keys: [   // tripped or fouled: pitches forward, arms out, lands flat and stays down
    [0.0, { L: [-0.1, 0.5], R: [0.15, 0.2], AL: [-0.4, 0.5], AR: [0.5, 0.5] }],
    [0.3, { L: [-0.45, 0.6], R: [0.2, 0.3], AL: [-1.3, 0.3], AR: [1.5, 0.3], rot: 0.55, hy: 0.04, px: 0.15 }],
    [0.7, { L: [-0.2, 0.25], R: [0.25, 0.4], AL: [Math.PI - 0.45, 0.1], AR: [Math.PI + 0.25, 0.1], rot: 1.35, hy: 0.36, px: 0.45 }],
    [1.0, { L: [-0.1, 0.15], R: [0.2, 0.3], AL: [Math.PI - 0.3, 0.2], AR: [Math.PI + 0.15, 0.2], rot: 1.52, hy: 0.43, px: 0.55 }]] },
  despair: { dur: 0.9, keys: [   // a defeat: both hands go to his head, knees soften, and he stays like that (built for videos/united-relegation; no lean: on a front-facing player lean tilts him sideways)
    [0.0, { L: [-0.06, 0], R: [0.06, 0], AL: [-0.16, 0.25], AR: [0.16, 0.25] }],
    [0.45, { L: [-0.08, 0.05], R: [0.08, 0.05], AL: [-2.35, 2.25], AR: [2.35, 2.25] }],
    [1.0, { L: [-0.1, 0.22], R: [0.1, 0.22], AL: [-2.3, 2.35], AR: [2.3, 2.35], hy: 0.04 }]] },
  slide: { dur: 1.1, keys: [   // sliding tackle: drop, lean back, leading leg out, skid along the grass, then settle
    [0.0, { L: [-0.15, 0.4], R: [0.25, 0.5], AL: [-0.5, 0.6], AR: [0.5, 0.6], lean: 0.15, hy: 0.04 }],
    [0.2, { L: [0.5, 0.9], R: [1.2, 0.1], AL: [-1.9, 0.3], AR: [1.0, 0.5], rot: 0.55, hy: 0.18, px: 0.1 }],
    [0.45, { L: [0.8, 1.0], R: [1.45, 0.0], AL: [-2.3, 0.2], AR: [0.6, 0.6], rot: 1.15, hy: 0.38, px: 0.25 }],
    [0.8, { L: [0.85, 1.0], R: [1.5, 0.0], AL: [-2.4, 0.2], AR: [0.5, 0.6], rot: 1.25, hy: 0.42, px: 0.3 }],
    [1.0, { L: [0.8, 1.1], R: [1.35, 0.15], AL: [-2.2, 0.3], AR: [0.6, 0.7], rot: 1.2, hy: 0.42, px: 0.3 }]] },
  // sold by a check-back: a defender lunges for the ball, drops onto both knees and skids on past it (the path keeps him moving), arms flung out, and stays kneeling
  // (built for videos/real-arsenal: "leaving Konsa sliding on his knees"). dir = the side he lunges to. Thighs stay near upright and the shins fold right back under him.
  kneeslide: { dur: 0.9, hold: true, keys: [
    [0.0, { L: [-0.12, 0.35], R: [0.14, 0.3], AL: [-0.5, 0.6], AR: [0.5, 0.6], hy: 0.03 }],
    [0.22, { L: [-0.2, 0.55], R: [0.5, 0.35], AL: [-1.0, 0.4], AR: [1.25, 0.3], hy: 0.12, rot: 0.14, px: 0.06 }],
    [0.45, { L: [-0.1, 1.45], R: [0.16, 1.45], AL: [-1.55, 0.3], AR: [1.6, 0.25], hy: 0.25, rot: 0.06, px: 0.1 }],
    [0.7, { L: [-0.1, 1.55], R: [0.12, 1.55], AL: [-1.8, 0.2], AR: [1.75, 0.2], hy: 0.27, rot: -0.04, px: 0.12 }],
    [1.0, { L: [-0.12, 1.55], R: [0.12, 1.55], AL: [-0.55, 0.5], AR: [0.5, 0.5], hy: 0.27, rot: 0.0, lean: 0.04, px: 0.12 }]] },
};
function mixPose(a, b, k) {
  const o = {};
  for (const key of Object.keys(P0)) {
    const x = a[key] != null ? a[key] : P0[key], y = b[key] != null ? b[key] : P0[key];
    o[key] = Array.isArray(x) ? [lerp(x[0], y[0], k), lerp(x[1], y[1], k)] : lerp(x, y, k);
  }
  return o;
}
// Keyframes are joined by a monotone cubic spline (PCHIP): the motion keeps its speed through every key and eases only at real extremes,
// so nothing stops and starts at each key any more (user: the keeper "moves like a robot").
function keyPose(keys, f) {
  const n = keys.length, val = (idx, key, j) => { const q = keys[idx][1][key]; const v = q != null ? q : P0[key]; return j == null ? v : v[j]; };
  if (f <= keys[0][0]) return mixPose(keys[0][1], keys[0][1], 0);
  if (f >= keys[n - 1][0]) return mixPose(keys[n - 1][1], keys[n - 1][1], 0);
  let i = 1; while (i < n - 1 && f > keys[i][0]) i++;
  const ta = keys[i - 1][0], tb = keys[i][0], h = tb - ta, s = (f - ta) / h;
  const h00 = 2 * s * s * s - 3 * s * s + 1, h10 = s * s * s - 2 * s * s + s, h01 = -2 * s * s * s + 3 * s * s, h11 = s * s * s - s * s;
  const comp = (key, j) => {
    const d = k => (val(k + 1, key, j) - val(k, key, j)) / (keys[k + 1][0] - keys[k][0]);
    const tan = k => {
      if (k === 0) return d(0);
      if (k === n - 1) return d(n - 2);
      const d0 = d(k - 1), d1 = d(k); if (d0 * d1 <= 0) return 0;
      const h0 = keys[k][0] - keys[k - 1][0], h1 = keys[k + 1][0] - keys[k][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
      return (w1 + w2) / (w1 / d0 + w2 / d1);
    };
    return h00 * val(i - 1, key, j) + h10 * h * tan(i - 1) + h01 * val(i, key, j) + h11 * h * tan(i);
  };
  const o = {};
  for (const key of Object.keys(P0)) o[key] = Array.isArray(P0[key]) ? [comp(key, 0), comp(key, 1)] : comp(key);
  return o;
}
function mirrorPose(ps) { return { ...ps, rot: -ps.rot, px: -ps.px, lean: -ps.lean, AL: [-ps.AR[0], ps.AR[1]], AR: [-ps.AL[0], ps.AL[1]], L: [-ps.R[0], ps.R[1]], R: [-ps.L[0], ps.L[1]] }; }
function loopPose(name, t) {
  if (name === 'run') {   // athletic run: arms tucked and pumping, strong knee drive, a bob twice per stride (the old one looked goofy)
    const ph = t / 0.42 * Math.PI * 2, s = Math.sin(ph), c2 = Math.cos(ph * 2);
    return { ...P0, L: [-0.05 + 0.03 * s, Math.max(0, s) * 1.35], R: [0.05 + 0.03 * s, Math.max(0, -s) * 1.35],
      AL: [-0.12, lerp(0.35, -2.4, (1 + s) / 2)], AR: [0.12, lerp(0.35, -2.4, (1 - s) / 2)], armsFront: 1,   // arms swing in front of the body (seen from behind)
      hy: -0.035 * (0.5 + 0.5 * c2), rot: 0.035 * s, px: 0.012 * s, lean: 0 };
  }
  if (name === 'celebrate') {
    const ph = t / 0.7 * Math.PI * 2, j = Math.abs(Math.sin(ph));
    return { ...P0, L: [-0.12, 0.3 * j], R: [0.12, 0.3 * j], AL: [Math.PI - 0.35 + 0.15 * Math.sin(ph * 2), 0.1], AR: [Math.PI + 0.35 - 0.15 * Math.sin(ph * 2), 0.1], hy: -0.09 * j };
  }
  if (name === 'fold') {   // arms folded across the chest, chin up, a slow sway: a cool, still celebration (Mbappé's); forearms meet in front of the chest (front-facing)
    const b = Math.sin(t * 2.2);
    return { ...P0, L: [-0.1, 0], R: [0.1, 0], AL: [0.12, -1.72], AR: [-0.12, -1.6], armsFront: 1, hy: 0.004 * b, rot: 0.02 * b };
  }
  if (name === 'siu') {   // jump, then land with legs wide and both arms thrown down and out, and hold it
    const j = Math.min(1, t / 0.5), air = Math.sin(Math.PI * j), land = ease(clamp((t - 0.42) / 0.16, 0, 1)), pulse = t > 0.6 ? 0.012 * Math.sin((t - 0.6) * 3) : 0;
    return { ...P0, L: [lerp(-0.1, -0.34, land), 0.5 * air * (1 - land)], R: [lerp(0.1, 0.34, land), 0.5 * air * (1 - land)],
      AL: [lerp(-(Math.PI - 0.5), -0.62, land), 0.05], AR: [lerp(Math.PI - 0.5, 0.62, land), 0.05], hy: -0.32 * air * (1 - land * 0.9) + 0.03 * land + pulse, lean: -0.05 * land };
  }
  if (name === 'ready') {   // a keeper's stance (and a defender's jockey): knees bent, hands up and out, weight shifting from foot to foot, a slow side-to-side shuffle
    const sh = Math.sin(t * 1.9), cs = Math.cos(t * 1.9);
    return { ...P0, L: [-0.22 + 0.05 * sh, 0.28 + 0.12 * Math.max(0, cs)], R: [0.22 + 0.05 * sh, 0.28 + 0.12 * Math.max(0, -cs)],
      AL: [-0.55 + 0.07 * Math.sin(t * 3.1 + 1), 1.6 + 0.12 * Math.sin(t * 2.3)], AR: [0.55 - 0.07 * Math.sin(t * 3.1), 1.6 + 0.12 * Math.sin(t * 2.7 + 2)],
      hy: 0.06 + 0.012 * Math.sin(t * 5.2), px: 0.04 * sh, lean: 0.05 * sh };
  }
  if (name === 'shuffle') {   // a keeper moving along a path (stepping off his line): short quick steps, low, hands up
    const ph = t / 0.46 * Math.PI * 2, s = Math.sin(ph);
    return { ...P0, L: [-0.2 + 0.16 * s, 0.22 + Math.max(0, s) * 0.55], R: [0.2 + 0.16 * s, 0.22 + Math.max(0, -s) * 0.55], AL: [-0.55, 1.6], AR: [0.55, 1.6], hy: 0.06 - 0.014 * Math.abs(s), lean: 0.03 };
  }
  const b = Math.sin(t * 2.6);
  return { ...P0, AL: [-0.16 - 0.03 * b, 0.25], AR: [0.16 + 0.03 * b, 0.25], hy: 0.004 * b };
}
// One action at fraction f (0..1) of its run, mirrored for dir -1 (and for left-footers' strikes).
function actFrame(a, f) {
  let ps = keyPose(ACTIONS[a.action].keys, clamp(f, 0, 1));
  if (a.dir === -1 || (a.foot === 'left' && a.action === 'kick')) ps = mirrorPose(ps);
  return ps;
}
// "actions": [{action, delay, dir, dur}, ...] on one player: a keeper that lunges at one shot after another, then dives and gets up. Between actions he returns to his
// stance; a dive holds where he lands and a get-up (stay) leaves him standing where he got up.
function poseFromActions(p, t, baseFn) {
  const L = p.actions; let i = -1;
  for (let k = 0; k < L.length; k++) if (t >= (L[k].delay || 0)) i = k;
  if (i < 0) return baseFn(t);
  const offAt = k => { let o = 0; for (let j = 0; j < k; j++) if (L[j].action && ACTIONS[L[j].action].stay) o += actFrame(L[j], 1).px; return o; };
  const a = L[i], d = a.delay || 0;
  if (a.loop) {   // {loop: "celebrate", delay}: from that moment he stays in a looping pose (a scorer's celebration), blended in over 0.15 s
    const off0 = (() => { let o = 0; for (let j = 0; j < i; j++) if (ACTIONS[L[j].action] && ACTIONS[L[j].action].stay) o += actFrame(L[j], 1).px; return o; })();
    let ps = { ...loopPose(a.loop, t - d), px: loopPose(a.loop, t - d).px + off0 };
    const prev = i === 0 ? baseFn(t) : poseFromActions({ actions: L.slice(0, i) }, t, baseFn), bl = clamp((t - d) / 0.15, 0, 1);
    return bl < 1 ? mixPose(prev, ps, ease(bl)) : ps;
  }
  const A = ACTIONS[a.action], dur = a.dur || A.dur, off = offAt(i);
  const shift = (ps, o) => ({ ...ps, px: ps.px + o });
  if (t < d + dur) {
    let ps = shift(actFrame(a, (t - d) / dur), off);
    const prev = i === 0 ? baseFn(t) : poseFromActions({ actions: L.slice(0, i) }, t, baseFn);
    const bl = clamp((t - d) / 0.12, 0, 1); if (bl < 1) ps = mixPose(prev, ps, ease(bl));
    return ps;
  }
  const end = shift(actFrame(a, 1), off);
  if (A.hold) return end;
  const after = shift(baseFn(t), off + (A.stay ? actFrame(a, 1).px : 0)), rk = clamp((t - d - dur) / (a.recover || 0.3), 0, 1);
  return rk >= 1 ? after : mixPose(end, after, ease(rk));
}
function poseFor(p, t, walking) {
  const isKeeper = p.pose === 'keeper', baseName = p.before || (isKeeper ? 'ready' : 'idle');
  const baseFn = tt => walking ? loopPose(isKeeper ? 'shuffle' : 'run', tt) : loopPose(baseName, tt);
  if (p.actions && p.actions.length) return withHops(p, poseFromActions(p, t, baseFn), t);
  // only a goalkeeper dives: an outfield player's "dive" becomes a standing block with a leg out (user: defenders must not dive like keepers)
  const d = p.actionDelay != null ? p.actionDelay : 0, name = p.action === 'dive' && !isKeeper && !p.gloves ? 'block' : p.action, A = ACTIONS[name];
  if (A) {
    const dur = p.actionDur || A.dur;
    const act = f => actFrame({ action: name, dir: p.dir, foot: p.foot }, f);
    const pre = tt => baseFn(tt);
    let ps;
    if (t >= d && t < d + dur) {   // blend in over 0.12s so the move doesn't snap
      ps = act((t - d) / dur);
      if (t - d < 0.12) ps = mixPose(pre(t), ps, ease((t - d) / 0.12));
    } else if (t >= d + dur) {
      ps = p.after ? loopPose(p.after, t - d - dur) : act(1);
      if (p.after && t - d - dur < 0.2) ps = mixPose(act(1), ps, ease((t - d - dur) / 0.2));
    } else ps = pre(t);
    return withHops(p, ps, t);
  }
  if (p.action === 'siu' && !walking) return withHops(p, t < d ? loopPose('idle', t) : loopPose('siu', t - d), t);   // siu: starts at actionDelay / actionAt, then holds
  if (p.action === 'celebrate' && !walking && d > 0) return withHops(p, t < d ? loopPose(p.before || 'idle', t) : loopPose('celebrate', t - d), t);   // celebrate: waits for actionDelay / actionAt (idle until then), then loops
  return withHops(p, walking ? loopPose(isKeeper ? 'shuffle' : 'run', t) : loopPose(p.action || baseName, t), t);
}
function withHops(p, ps, t) {   // "hops": [{t, dur}] — a small jump (e.g. hurdling a slide tackle)
  for (const h of p.hops || []) {
    const k = pr(t, h.t, h.dur || 0.45);
    if (k > 0 && k < 1) { ps = { ...ps }; ps.hy -= (h.height || 0.16) * Math.sin(Math.PI * k); ps.L = [ps.L[0], ps.L[1] + 0.8 * Math.sin(Math.PI * k)]; ps.R = [ps.R[0], ps.R[1] + 0.8 * Math.sin(Math.PI * k)]; }
  }
  return ps;
}
// Where a rigged player's hands are (screen px, relative to his feet), mirroring rigBody's transforms. Used for real saves.
function rigHands(u, p, t) {
  const ps = poseFor(p, t, false), out = [];
  for (const [side, arm] of [[-1, ps.AL], [1, ps.AR]]) {
    const [a, e] = arm;
    let x = side * u * 0.15, y = -u * 0.3;
    x += Math.sin(a) * u * 0.14; y += Math.cos(a) * u * 0.14;
    x += Math.sin(a + side * e) * u * 0.15; y += Math.cos(a + side * e) * u * 0.15;
    const r1 = ps.lean, x1 = x * Math.cos(r1) - y * Math.sin(r1), y1 = x * Math.sin(r1) + y * Math.cos(r1);
    const r2 = ps.rot, x2 = x1 * Math.cos(r2) - y1 * Math.sin(r2), y2 = x1 * Math.sin(r2) + y1 * Math.cos(r2);
    out.push([x2 + ps.px * u, y2 + (-0.5 + ps.hy) * u]);
  }
  return out;
}
function limb(x, y, a, len, w, col) {
  const x2 = x + Math.sin(a) * len, y2 = y + Math.cos(a) * len;
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke();
  return [x2, y2];
}
function rigBody(u, p, t, walking, c) {
  const ps = poseFor(p, t, walking);
  ctx.save();
  ctx.translate(ps.px * u, (-0.5 + ps.hy) * u);
  ctx.rotate(ps.rot);
  const lw = u * 0.075, Lt = u * 0.24, Ls = u * 0.25;
  for (const [side, leg] of [[-1, ps.L], [1, ps.R]]) {
    const [a, f] = leg, hx = side * u * 0.05;
    const [kx, ky] = limb(hx, u * 0.04, a, Lt * (1 - 0.15 * f), lw, c.skin);
    const sa = a + side * 0.25 * f + (f > 0 ? Math.PI * 0.0 : 0);
    const shinLen = Ls * (1 - 0.55 * f);
    const mx = kx + Math.sin(sa) * shinLen * 0.35, my = ky + Math.cos(sa) * shinLen * 0.35;
    limb(kx, ky, sa, shinLen * 0.35, lw * 0.95, c.skin);
    const [ax, ay] = limb(mx, my, sa, shinLen * 0.65, lw * 1.02, c.socks);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(-sa);
    ctx.fillStyle = '#15171c'; rrect(-lw * 0.62, -u * 0.015 - f * u * 0.03, lw * 1.24, u * 0.045 + f * u * 0.035, lw * 0.3); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = c.shorts; rrect(-u * 0.135, -u * 0.06, u * 0.27, u * 0.15, u * 0.02); ctx.fill();
  ctx.rotate(ps.lean);
  const drawRigArms = () => {
    for (const [side, arm] of [[-1, ps.AL], [1, ps.AR]]) {
      const [a, e] = arm, sx = side * u * 0.15, sy = -u * 0.3;
      const [ex, ey] = limb(sx, sy, a, u * 0.14, u * 0.07, c.k.sleeves || c.shirt);
      const [hx, hy] = limb(ex, ey, a + side * e, u * 0.15, u * 0.06, c.skin);
      if (p.gloves) { ctx.fillStyle = p.gloves; ctx.beginPath(); ctx.arc(hx, hy, u * 0.045, 0, 7); ctx.fill(); }
    }
  };
  if (ps.armsFront && !p.front) drawRigArms();
  ctx.fillStyle = c.shirt;
  ctx.beginPath(); ctx.moveTo(-u * 0.16, -u * 0.32); ctx.lineTo(u * 0.16, -u * 0.32); ctx.lineTo(u * 0.135, -u * 0.03); ctx.lineTo(-u * 0.135, -u * 0.03); ctx.closePath(); ctx.fill();
  if (c.k.stripes || c.k.checks || c.k.hoops || c.k.band) {
    ctx.save(); ctx.clip();
    const sq = u * 0.045;
    if (c.k.band) { const bw = u * 0.075; ctx.fillStyle = c.k.band[1] || '#ffffff'; ctx.fillRect(-bw / 2 - u * 0.012, -u * 0.33, bw + u * 0.024, u * 0.31); ctx.fillStyle = c.k.band[0]; ctx.fillRect(-bw / 2, -u * 0.33, bw, u * 0.31); }   // centre band (PSG)
    else if (c.k.stripes) for (let i = -4; i <= 4; i++) { ctx.fillStyle = c.k.stripes[(i + 8) % 2]; ctx.fillRect(i * sq - sq / 2, -u * 0.33, sq, u * 0.31); }
    else if (c.k.hoops) for (let r = 0; r < 6; r++) { ctx.fillStyle = c.k.hoops[r % 2]; ctx.fillRect(-u * 0.2, -u * 0.33 + r * u * 0.055, u * 0.4, u * 0.055); }
    else for (let r = 0; r < 8; r++) for (let cc = -4; cc <= 4; cc++) { ctx.fillStyle = c.k.checks[(r + cc + 16) % 2]; ctx.fillRect(cc * sq - sq / 2, -u * 0.33 + r * sq, sq, sq); }
    ctx.restore();
  }
  if (u > 50) {
    ctx.fillStyle = c.txt; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (p.front) { if (p.num != null) { font(800, u * 0.07, 'Inter', '0px'); ctx.fillText(String(p.num), u * 0.06, -u * 0.2); } }
    else {
      if (p.name) { font(700, Math.max(6, u * 0.034), 'Mono', `${u * 0.004}px`); ctx.fillText(p.name.toUpperCase(), 0, -u * 0.245); }
      if (p.num != null) { font(800, u * 0.12, 'Inter', '0px'); ctx.fillText(String(p.num), 0, -u * 0.1); }
    }
  }
  if (!(ps.armsFront && !p.front)) drawRigArms();
  ctx.fillStyle = c.skin; ctx.fillRect(-u * 0.025, -u * 0.37, u * 0.05, u * 0.06);
  ctx.beginPath(); ctx.arc(0, -u * 0.41, u * 0.062, 0, 7); ctx.fill();
  ctx.fillStyle = c.hair; ctx.beginPath();
  if (p.front) ctx.arc(0, -u * 0.425, u * 0.062, Math.PI * 1.05, Math.PI * 1.95);
  else ctx.arc(0, -u * 0.418, u * 0.06, Math.PI * 0.92, Math.PI * 2.08);
  ctx.fill();
  ctx.restore();
  return ps;
}

function drawPlayer(x, y, u, p, t, walk, alpha) {
  if (typeof toyOn === 'function' && toyOn()) return drawToyFigure(x, y, u, p, t, walk, alpha);
  let k = p.kit || {}, skin = p.skin || '#c68a63', hair = p.hair || '#1b1410';
  if (p.ghost) {
    k = { shirt: '#a9c0e4', shorts: '#a9c0e4', socks: '#a9c0e4', text: '#ffffff' };
    skin = '#c4d4ee'; hair = '#93a9cf'; alpha *= 0.5;
  }
  const shirt = k.shirt || '#c8102e', shorts = k.shorts || '#ffffff', socks = k.socks || shirt;
  const txt = k.text || '#ffffff';
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  if (p.action || p.actions || p.rig || p.pose === 'keeper' || (p.hops && p.hops.length)) {
    const ps = poseFor(p, t, walk > 0);
    const lift = Math.max(0, -ps.hy) * 3;
    ctx.fillStyle = `rgba(0,0,0,${0.3 / (1 + lift)})`;
    ctx.beginPath(); ctx.ellipse(ps.px * u + Math.sin(ps.rot) * u * 0.3, 0, u * (0.17 + Math.abs(Math.sin(ps.rot)) * 0.3), u * 0.035, 0, 0, 7); ctx.fill();
    rigBody(u, p, t, walk > 0, { k, skin, hair, shirt, shorts, socks, txt });
    if (p.tag != null) drawTag(u, p, t);
    drawNameLabel(u, p, t);
    ctx.restore();
    return;
  }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 0, u * 0.17, u * 0.035, 0, 0, 7); ctx.fill();
  const sw = Math.sin(t * 9) * walk, legW = u * 0.075, gap = u * 0.05;
  const suit = p.outfit === 'suit', suitC = p.suitColor || '#1a1d26';
  if (suit) {   // award-night suit: trousers, black shoes, jacket, white shirt and bow tie, no number
    for (const side of [-1, 1]) {
      const lift = Math.max(0, side * sw) * u * 0.05, lx = side * gap;
      ctx.fillStyle = suitC; rrect(lx - legW * 0.6, -u * 0.56 - lift, legW * 1.2, u * 0.53, legW * 0.2); ctx.fill();
      ctx.fillStyle = '#0b0c10'; rrect(lx - legW * 0.75, -u * 0.045 - lift, legW * 1.5, u * 0.05, legW * 0.3); ctx.fill();
    }
  }
  for (const side of suit ? [] : [-1, 1]) {
    const lift = Math.max(0, side * sw) * u * 0.05, lx = side * gap;
    ctx.fillStyle = skin; ctx.fillRect(lx - legW / 2, -u * 0.47 - lift, legW, u * 0.2);
    ctx.fillStyle = socks; rrect(lx - legW / 2, -u * 0.28 - lift, legW, u * 0.25, legW * 0.3); ctx.fill();
    ctx.fillStyle = '#15171c'; rrect(lx - legW * 0.6, -u * 0.04 - lift, legW * 1.2, u * 0.045, legW * 0.3); ctx.fill();
  }
  if (!suit) { ctx.fillStyle = shorts; rrect(-u * 0.135, -u * 0.56, u * 0.27, u * 0.15, u * 0.02); ctx.fill(); }
  const armsUp = p.pose === 'arms_up';
  // Arms are drawn after the torso, hanging just outside it, so they read as arms (they used to sit behind the shirt,
  // leaving only the hands poking out at the hips).
  const drawArms = () => {
    const sleeve = suit ? suitC : (k.sleeves || shirt), edge = shade(sleeve, -0.35);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(side * u * 0.165, -u * 0.8);
      ctx.rotate(armsUp ? side * 0.25 + Math.PI : p.pose === 'keeper' ? side * 0.95 : p.pose === 'wings' ? -side * (1.4 + Math.sin(t * 7) * 0.08) : p.pose === 'fists' ? -side * (2.35 + Math.sin(t * 9) * 0.12) : p.pose === 'shake' && side === (p.shakeSide || 1) ? -side * (0.95 + Math.sin(t * 9 + (p.x || 0)) * 0.12) : side * 0.1);
      ctx.lineWidth = Math.max(1, u * 0.006); ctx.strokeStyle = edge;
      if (suit) {
        rrect(-u * 0.04, -u * 0.01, u * 0.08, u * 0.28, u * 0.03); ctx.fillStyle = sleeve; ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f4f4f2'; ctx.fillRect(-u * 0.032, u * 0.255, u * 0.064, u * 0.02);
        ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, u * 0.3, u * 0.033, 0, 7); ctx.fill();
      } else {
        ctx.fillStyle = skin; rrect(-u * 0.028, u * 0.08, u * 0.056, u * 0.21, u * 0.028); ctx.fill();
        rrect(-u * 0.042, -u * 0.01, u * 0.084, u * 0.11, u * 0.025); ctx.fillStyle = sleeve; ctx.fill(); ctx.stroke();
        ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, u * 0.29, u * 0.03, 0, 7); ctx.fill();
      }
      if (p.gloves) { ctx.fillStyle = p.gloves; ctx.beginPath(); ctx.arc(0, u * 0.3, u * 0.042, 0, 7); ctx.fill(); }
      ctx.restore();
    }
  };
  ctx.fillStyle = suit ? suitC : shirt;
  ctx.beginPath();
  ctx.moveTo(-u * 0.16, -u * 0.82); ctx.lineTo(u * 0.16, -u * 0.82);
  ctx.lineTo(u * 0.135, suit ? -u * 0.5 : -u * 0.53); ctx.lineTo(-u * 0.135, suit ? -u * 0.5 : -u * 0.53); ctx.closePath(); ctx.fill();
  if (suit && p.front) {
    ctx.fillStyle = '#f4f4f2';   // shirt in the V of the jacket
    ctx.beginPath(); ctx.moveTo(-u * 0.055, -u * 0.82); ctx.lineTo(u * 0.055, -u * 0.82); ctx.lineTo(0, -u * 0.66); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = shade(suitC, 0.25); ctx.lineWidth = u * 0.008;   // lapels
    ctx.beginPath(); ctx.moveTo(-u * 0.06, -u * 0.82); ctx.lineTo(-u * 0.005, -u * 0.64); ctx.moveTo(u * 0.06, -u * 0.82); ctx.lineTo(u * 0.005, -u * 0.64); ctx.stroke();
    if (p.tie) {   // business suit (managers on the touchline): a long tie instead of a bow tie
      ctx.fillStyle = p.tie === true ? '#7a1420' : p.tie;
      ctx.beginPath(); ctx.moveTo(-u * 0.014, -u * 0.815); ctx.lineTo(u * 0.014, -u * 0.815); ctx.lineTo(u * 0.009, -u * 0.8); ctx.lineTo(u * 0.016, -u * 0.69);
      ctx.lineTo(0, -u * 0.665); ctx.lineTo(-u * 0.016, -u * 0.69); ctx.lineTo(-u * 0.009, -u * 0.8); ctx.closePath(); ctx.fill();
    } else {
    ctx.fillStyle = '#0b0c10';   // bow tie
    ctx.beginPath(); ctx.moveTo(0, -u * 0.8); ctx.lineTo(-u * 0.032, -u * 0.815); ctx.lineTo(-u * 0.032, -u * 0.785); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -u * 0.8); ctx.lineTo(u * 0.032, -u * 0.815); ctx.lineTo(u * 0.032, -u * 0.785); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = shade(suitC, 0.4);
    for (const by of [-0.6, -0.55]) { ctx.beginPath(); ctx.arc(0, by * u, u * 0.007, 0, 7); ctx.fill(); }
  }
  if (!suit && (k.stripes || k.checks || k.hoops || k.band)) {
    ctx.save();
    ctx.clip();
    const sq = u * 0.045;
    if (k.band) {   // a vertical centre band with thin edges (PSG's Hechter stripe): band: [colour, edge]
      const bw = u * 0.075; ctx.fillStyle = k.band[1] || '#ffffff'; ctx.fillRect(-bw / 2 - u * 0.012, -u * 0.83, bw + u * 0.024, u * 0.31); ctx.fillStyle = k.band[0]; ctx.fillRect(-bw / 2, -u * 0.83, bw, u * 0.31);
    } else if (k.stripes) {
      for (let i = -4; i <= 4; i++) { ctx.fillStyle = k.stripes[(i + 8) % 2]; ctx.fillRect(i * sq - sq / 2, -u * 0.83, sq, u * 0.31); }
    } else if (k.hoops) {   // horizontal bands (QPR)
      for (let r = 0; r < 6; r++) { ctx.fillStyle = k.hoops[r % 2]; ctx.fillRect(-u * 0.2, -u * 0.83 + r * u * 0.055, u * 0.4, u * 0.055); }
    } else {
      for (let r = 0; r < 8; r++) for (let c = -4; c <= 4; c++) {
        ctx.fillStyle = k.checks[(r + c + 16) % 2]; ctx.fillRect(c * sq - sq / 2, -u * 0.83 + r * sq, sq, sq);
      }
    }
    ctx.restore();
  }
  if (!suit) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(-u * 0.135, -u * 0.56, u * 0.27, u * 0.03); }
  drawArms();   // before the lettering, so sleeves never cover the name
  const fitName = (txt, weight, size, fam, sp, maxW) => {   // shrink the name until it fits between the sleeves
    font(weight, size, fam, sp); const w = ctx.measureText(txt).width;
    if (w > maxW) font(weight, size * maxW / w, fam, sp);
  };
  if (suit) { /* no name or number on a suit */ }
  else if (u > 50 && p.front && p.chest) {   // hero shot from the front: name and big number on the chest
    ctx.fillStyle = txt; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (p.name) { fitName(p.name.toUpperCase(), 800, u * 0.04, 'Inter', `${u * 0.003}px`, u * 0.2); ctx.fillText(p.name.toUpperCase(), 0, -u * 0.735); }
    if (p.num != null) { font(800, u * 0.12, 'Inter', '0px'); ctx.fillText(String(p.num), 0, -u * 0.6); }
  } else if (u > 50 && p.front) {
    ctx.fillStyle = txt; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (p.num != null) { font(800, u * 0.07, 'Inter', '0px'); ctx.fillText(String(p.num), u * 0.06, -u * 0.7); }
  } else if (u > 50) {
    ctx.fillStyle = txt; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (p.name) { fitName(p.name.toUpperCase(), 700, Math.max(6, u * 0.034), 'Mono', `${u * 0.004}px`, u * 0.2); ctx.fillText(p.name.toUpperCase(), 0, -u * 0.745); }
    if (p.num != null) { font(800, u * 0.12, 'Inter', '0px'); ctx.fillText(String(p.num), 0, -u * 0.6); }
  }
  ctx.fillStyle = skin; ctx.fillRect(-u * 0.025, -u * 0.87, u * 0.05, u * 0.06);
  ctx.beginPath(); ctx.arc(0, -u * 0.91, u * 0.062, 0, 7); ctx.fill();
  ctx.fillStyle = hair; ctx.beginPath();
  if (p.front) ctx.arc(0, -u * 0.925, u * 0.062, Math.PI * 1.05, Math.PI * 1.95);
  else ctx.arc(0, -u * 0.918, u * 0.06, Math.PI * 0.92, Math.PI * 2.08);
  ctx.fill();
  if (p.headset) {
    ctx.strokeStyle = '#1c1d22'; ctx.lineWidth = u * 0.016; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -u * 0.915, u * 0.072, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
    ctx.fillStyle = '#26272d';
    for (const sd of [-1, 1]) { rrect(sd * u * 0.07 - u * 0.022, -u * 0.94, u * 0.044, u * 0.06, u * 0.015); ctx.fill(); }
    ctx.lineWidth = u * 0.008; ctx.beginPath(); ctx.moveTo(u * 0.07, -u * 0.89); ctx.quadraticCurveTo(u * 0.12, -u * 0.86, u * 0.1, -u * 0.83); ctx.stroke();
  }
  if (armsUp && p.trophy) drawTrophy(0, -u * 1.2, u);
  if (p.tag != null) drawTag(u, p, t);
  drawNameLabel(u, p, t);
  ctx.restore();
}
// Name label: a small pill above a player's head (label, labelDelay|labelAt), so a player is named on screen the moment he's named in the voice.
function drawNameLabel(u, p, t) {
  const ow = S.owner; S.owner = 'label ' + (p.label || p.name || '');
  try { drawNameLabel0(u, p, t); } finally { S.owner = ow; }
}
function drawNameLabel0(u, p, t) {
  if (!p.label || (p.labelUntil != null && t >= p.labelUntil)) return;   // labelUntil: the name pill goes away (e.g. when the goal is scored)
  const k = eBack(pr(t, p.labelDelay != null ? p.labelDelay : (p.delay || 0) + 0.3, 0.3)); if (k <= 0.002) return;   // eBack(0) is a hair above 0: an invisible label was still registered (and audited) off-screen
  const fs = clamp(u * 0.075, 20, 40), y = -u * (p.tag != null ? 1.55 : 1.1);
  ctx.save(); if (p.ghost) ctx.globalAlpha = Math.min(1, ctx.globalAlpha * 2); ctx.translate(0, y); ctx.scale(k, k); font(700, fs, 'Inter');   // a ghost's name pill stays readable (the ghost itself is half see-through)
  const w = ctx.measureText(p.label).width + fs * 1.1;
  ctx.fillStyle = 'rgba(255,255,255,0.94)'; rrect(-w / 2, -fs * 0.8, w, fs * 1.6, fs * 0.8); ctx.fill();
  ctx.fillStyle = '#16181d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.label, 0, fs * 0.06);
  ctx.restore();
}
function drawTag(u, p, t) {
  const ow = S.owner; S.owner = 'tag ' + (p.name || '');
  try { drawTag0(u, p, t); } finally { S.owner = ow; }
}
function drawTag0(u, p, t) {
  {
    const kt = pr(t, p.tagDelay != null ? p.tagDelay : 0.4, 0.4);
    if (kt > 0.002) {
      ctx.save();
      ctx.translate(0, -u * 1.13);
      ctx.scale(eBack(kt), eBack(kt));
      font(800, u * 0.3, 'Inter', '-2px');
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      const g = ctx.createLinearGradient(0, -u * 0.25, 0, 0);
      g.addColorStop(0, GOLD[0]); g.addColorStop(1, GOLD[2]);
      // dark outline under the gold so the number reads on any background (bright stage lights, crowds); user: the hook must work on mute
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(4, u * 0.02); ctx.strokeStyle = 'rgba(12,9,6,0.88)';
      ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 18; ctx.strokeText(String(p.tag), 0, 0);
      ctx.fillStyle = g; ctx.shadowColor = 'rgba(241,196,83,0.35)'; ctx.shadowBlur = 24;
      ctx.fillText(String(p.tag), 0, 0);
      if (p.tagLabel) {
        ctx.shadowBlur = 0; font(600, u * 0.036, 'Mono', `${u * 0.006}px`);
        const lab = p.tagLabel.toUpperCase(), lw = ctx.measureText(lab).width;
        ctx.fillStyle = 'rgba(8,8,10,0.62)'; rrect(-lw / 2 - u * 0.016, u * 0.029, lw + u * 0.032, u * 0.047, u * 0.0235); ctx.fill();
        ctx.fillStyle = '#efe2bf'; ctx.fillText(lab, 0, u * 0.065);
      }
      ctx.restore();
    }
  }
}

function drawPlayers(cam, lt, players) {
  const list = [];
  for (let p of players) {
    const pIdx = players.indexOf(p);
    let x = p.x || 0, z = p.z || 0, walk = 0, heading = [0, 1];
    const wp = (p.web != null || p.webRival != null) ? webPlayerPos(p, lt) : null;
    if (wp) { x = wp.x; z = wp.z; walk = wp.walk; heading = wp.heading;
      if (wp.tackle) { p = Object.assign({}, p, { action: 'slide', actionDelay: wp.tackle.delay, actionDur: 1.1, dir: wp.tackle.dir }); walk = 0; } }
    else if (p.path && p.pathT) {   // a timed route: pathT[i] = the second he reaches point i (two equal points = he stops there, e.g. to strike), so he can run, stop and run again
      const pts = p.path, T = p.pathT, tt = lt - (p.delay || 0);
      let i = 0; while (i < pts.length - 2 && tt >= T[i + 1]) i++;
      const f = clamp((tt - T[i]) / Math.max(1e-6, T[i + 1] - T[i]), 0, 1);
      x = lerp(pts[i][0], pts[i + 1][0], f); z = lerp(pts[i][1], pts[i + 1][1], f);
      const seg = j => { const dx = pts[j + 1][0] - pts[j][0], dz = pts[j + 1][1] - pts[j][1], L = Math.hypot(dx, dz); return L > 1e-4 ? [dx / L, dz / L] : null; };
      let sg = seg(i), j = i; while (!sg && j > 0) { j--; sg = seg(j); } j = i; while (!sg && j < pts.length - 2) { j++; sg = seg(j); }
      heading = sg || [0, 1]; walk = tt > T[0] && tt < T[T.length - 1] && seg(i) && f > 0 && f < 1 ? 1 : 0;
    }
    else if (p.path) {   // runs along a route at a steady pace (no easing, so he never looks like he's running on the spot)
      const pts = p.path, segs = []; let total = 0;
      for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); total += d; }
      const k = clamp((lt - (p.delay || 0)) / (p.pathDur || 3), 0, 1);
      let dist = k * total, i = 0;
      while (i < segs.length - 1 && dist > segs[i]) { dist -= segs[i]; i++; }
      const f = segs[i] ? dist / segs[i] : 0;
      x = lerp(pts[i][0], pts[i + 1][0], f); z = lerp(pts[i][1], pts[i + 1][1], f);
      heading = [(pts[i + 1][0] - pts[i][0]) / (segs[i] || 1), (pts[i + 1][1] - pts[i][1]) / (segs[i] || 1)];
      walk = k > 0 && k < 1 ? 1 : 0;
    } else if (p.action === 'kick' && p.runup !== false && p.actionDelay != null && S.cur && S.cur._hype) {   // hype: a short run-up into the strike
      const rd = p.runupDur || 0.75, back = p.runup || 3.2, k = pr(lt, p.actionDelay - rd, rd), sd = p.foot === 'left' ? 1 : -1, dir = p.front ? -1 : 1;
      x = lerp(x + sd * back * 0.35, x, k); z = lerp(z - dir * back, z, k);
      heading = [-sd * 0.35, dir]; walk = k > 0 && k < 1 ? 1 : 0;
    } else if (p.enter === 'walk') {
      const k = pr(lt, p.delay || 0, p.walkDur || 1.8);
      x = lerp(p.fromX != null ? p.fromX : x, x, eOut(k));
      z = lerp(p.fromZ != null ? p.fromZ : z - 6, z, eOut(k));
      walk = k < 1 ? 1 - k * 0.6 : 0;
    }
    const q = toCam(cam, [x, 0, z]);
    if (q[2] < NEAR + 0.5) continue;
    const pp = p.frontT != null && lt - (p.delay || 0) >= p.frontT ? Object.assign({}, p, { front: !p.front }) : p;   // frontT: he turns to face the camera (a scorer wheeling away)
    list.push({ p: pp, q, walk, idx: pIdx });
    const dt0 = lt - (p.delay || 0), hasBall = (p.dribbleFrom == null || dt0 >= p.dribbleFrom) && (p.dribbleUntil == null || dt0 < p.dribbleUntil);   // dribbleFrom/Until: seconds after his path starts (he wins it / loses it)
    if (p.dribble && hasBall && (walk > 0 || (p.action === 'run' && !p.path))) {   // he runs with the ball: a touch every other stride pushes it ahead
      const ph = ((((dt0 - (p.dribbleUntil != null ? p.dribbleUntil : 0)) / 0.84) % 1) + 1) % 1, push = Math.sin(ph * Math.PI), dirz = p.front ? -1 : 1, lead = 0.45 + 0.55 * push;   // anchored to dribbleUntil: at that second the ball is exactly 0.45 m ahead, where a resting ball card can take over
      const hx = p.path ? heading[0] : 0, hz = p.path ? heading[1] : dirz;   // the ball runs ahead in the direction he's going
      const side = p.foot === 'left' ? -0.18 : 0.18;   // ball on his stronger foot
      const bp = [x + side * hz + hx * lead, 0.11, z + hz * lead - side * hx];
      const bq = toCam(cam, bp);
      if (bq[2] > NEAR) list.push({ q: bq, dribbleBall: true, spin: lt * 12 });
    }
  }
  for (const o of list) {
    const s = proj(o.q);
    S.anchors[o.idx != null ? o.idx : players.indexOf(o.p)] = { x: s[0], y: s[1], u: FOC * 1.85 / o.q[2] };
  }
  // balls in the world (resting ball, shots) are drawn in depth order with the players, so they pass behind or in front correctly
  for (const it of S.cur ? S.cur.cards : []) {
    const c = it.obj, ct = S.t - it.start;
    if (ct < 0 || !(c.type === 'ball' || c.type === 'vehicle' || (c.type === 'ballpath' && c.world))) continue;
    if (c.type === 'ball' && c.until != null && ct >= c.until) continue;
    if (c.type === 'ballpath' && ct >= (c.dur || 1.6) && c.flash === false && c.saveBy == null) continue;
    const q = toCam(cam, c.type === 'ball' ? c.point : c.type === 'vehicle' ? vehicleWorld(c, ct) : ballWorld(c, ct));
    if (q[2] < NEAR) continue;
    list.push({ q, ball: c, ct });
  }
  list.sort((a, b) => b.q[2] - a.q[2]);
  drawShotMaps(cam);
  drawUnderPens();
  for (const o of list) {
    if (o.ball) { ctx.save(); CARDS[o.ball.type](o.ball, o.ct, W / 2, 0, 0); ctx.restore(); continue; }
    if (o.dribbleBall) {
      const s2 = proj(o.q), r = Math.max(3, FOC * 0.11 / o.q[2]) * ballK();
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(s2[0], s2[1] + r * 0.9, r * 1.3, r * 0.35, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(s2[0], s2[1]); ctx.rotate(o.spin); drawBall(0, 0, r); ctx.restore();
      continue;
    }
    const s = proj(o.q), u = FOC * 1.85 / o.q[2];
    const alpha = o.p.enter === 'fade' ? eOut(pr(lt, o.p.delay || 0, 0.5)) : 1;
    const pk = pixelK(o.p, lt);
    if (pk != null) drawPixelPlayer(s[0], s[1], u, o.p, lt, o.walk, alpha, pk); else drawPlayer(s[0], s[1], u, o.p, lt, o.walk, alpha);
    S.anchors[players.indexOf(o.p)] = { x: s[0], y: s[1], u };
  }
}

function drawConfetti(lt, colors, seed) {
  const R = rng(seed);
  for (let i = 0; i < 190; i++) {
    const x0 = R() * W, sp = 140 + R() * 240, ph = R() * 6.28, delay = R() * 1.4, sz = 9 + R() * 12;
    const c = colors[Math.floor(R() * colors.length)];
    const tt = lt - delay;
    if (tt < 0) continue;
    const y = -40 + (tt * sp) % (H + 80);
    ctx.save();
    ctx.translate(x0 + Math.sin(tt * 2 + ph) * 40, y);
    ctx.rotate(tt * 3 + ph);
    ctx.scale(1, Math.cos(tt * 5 + ph));
    ctx.fillStyle = c;
    ctx.fillRect(-sz / 2, -sz / 4, sz, sz / 2);
    ctx.restore();
  }
}

// ---------- text ----------
function parseHL(s) {
  const out = [];
  let acc = false, space = false;
  for (const part of String(s).split(/(\[|\])/)) {
    if (part === '[') { acc = true; continue; }
    if (part === ']') { acc = false; continue; }
    for (const w of part.split(/(\s+)/)) {
      if (!w) continue;
      if (/^\s+$/.test(w)) { space = true; continue; }
      out.push({ w, acc, space: space && out.length > 0 });
      space = false;
    }
  }
  return out;
}
const HL = { size: 78, lh: 90, x: 80, y: 410, maxW: 920 };
function layoutHL(s) {
  font(700, HL.size, 'Inter', '-1.5px');
  const sp = ctx.measureText(' ').width, lines = [[]];
  let x = 0;
  for (const tk of parseHL(s)) {
    const w = ctx.measureText(tk.w).width, gap = tk.space ? sp : 0;
    if (tk.space && x + gap + w > HL.maxW && lines[lines.length - 1].length) { lines.push([]); x = 0; }
    else x += gap;
    lines[lines.length - 1].push({ ...tk, x });
    x += w;
  }
  return lines;
}
function drawHeadline(text, inT, outT, accent, wordT) {
  if (typeof toyOn === 'function' && toyOn()) return drawToyHeadline(text, inT, outT, accent, wordT);
  const lines = layoutHL(text);
  font(700, HL.size, 'Inter', '-1.5px');
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  const n = lines.reduce((m, l) => m + l.length, 0);
  let idx = 0;
  lines.forEach((line, li) => {
    const a = eOut(pr(inT, 0.05 + li * 0.08, 0.45));
    const o = outT != null ? pr(outT, 0, 0.22) : 0;
    ctx.save();
    ctx.globalAlpha = a * (1 - o);
    const y = HL.y + li * HL.lh + (1 - a) * 30 - o * 14;
    for (const tk of line) {
      if (wordT != null) {   // hook: the whole claim is readable on frame 0 (half of viewers decide in the first second, on mute);
        // each word then punches up in turn, roughly with the voice, so the text still moves
        const k = pr(wordT, 0.1 + idx * (1.4 / Math.max(1, n)), 0.3); idx++;
        const w = ctx.measureText(tk.w).width, pk = Math.sin(Math.PI * k), sc = 1 + 0.07 * pk;
        ctx.save();
        ctx.translate(HL.x + tk.x + w / 2, y - HL.size * 0.35); ctx.scale(sc, sc); ctx.translate(-(HL.x + tk.x + w / 2), -(y - HL.size * 0.35));
        ctx.fillStyle = tk.acc ? (accent || S.accent) : '#f4f2ec'; ctx.fillText(tk.w, HL.x + tk.x, y);
        if (!tk.acc && pk > 0) { ctx.globalAlpha *= 0.75 * pk; ctx.fillStyle = accent || S.accent; ctx.fillText(tk.w, HL.x + tk.x, y); }   // the word being said flashes
        ctx.restore(); continue;
      }
      ctx.fillStyle = tk.acc ? (accent || S.accent) : '#f4f2ec';
      ctx.fillText(tk.w, HL.x + tk.x, y);
    }
    ctx.restore();
  });
}
function drawKicker(text, a) {
  if (typeof toyOn === 'function' && toyOn()) return drawToyKicker(text, a);
  if (!text) return;
  ctx.save();
  ctx.globalAlpha = a;
  const full = '— ' + text.toUpperCase();
  font(500, 23, 'Mono', '5px');
  const tw = ctx.measureText(full).width;
  if (tw > HL.maxW) { const k = HL.maxW / tw; font(500, Math.max(14, 23 * k), 'Mono', Math.max(0.5, 5 * k) + 'px'); }   // a long label shrinks to fit the headline's width (it was cut off at the edge)
  ctx.fillStyle = '#8b919c'; ctx.textAlign = 'left';
  ctx.fillText(full, HL.x, HL.y - 92);
  ctx.restore();
}
// The channel's shirt logo: a blue shirt with yellow trim and a yellow 6 (user's choice). spec.brandShirt: [body, trim] overrides.
function drawBrandShirt(cx, cy, size) {
  const [body, trim] = S.spec.brandShirt || ['#1f4fd1', '#f7d117'];
  drawShirtIcon(cx, cy, size, body, null);
  ctx.save(); ctx.translate(cx, cy);
  const s = size;
  ctx.strokeStyle = trim; ctx.lineWidth = Math.max(2, s * 0.05); ctx.lineJoin = 'round';
  ctx.beginPath();   // outline trim, same path as drawShirtIcon
  ctx.moveTo(-s * 0.18, -s * 0.4); ctx.lineTo(-s * 0.5, -s * 0.22); ctx.lineTo(-s * 0.4, 0); ctx.lineTo(-s * 0.3, -s * 0.06);
  ctx.lineTo(-s * 0.3, s * 0.42); ctx.lineTo(s * 0.3, s * 0.42); ctx.lineTo(s * 0.3, -s * 0.06); ctx.lineTo(s * 0.4, 0);
  ctx.lineTo(s * 0.5, -s * 0.22); ctx.lineTo(s * 0.18, -s * 0.4); ctx.quadraticCurveTo(0, -s * 0.25, -s * 0.18, -s * 0.4);
  ctx.stroke();
  ctx.fillStyle = trim;   // collar and sleeve cuffs
  ctx.beginPath(); ctx.moveTo(-s * 0.18, -s * 0.4); ctx.quadraticCurveTo(0, -s * 0.25, s * 0.18, -s * 0.4); ctx.quadraticCurveTo(0, -s * 0.17, -s * 0.18, -s * 0.4); ctx.fill();
  font(900, s * 0.42, 'Inter'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = trim;
  ctx.fillText('6', 0, s * 0.1);
  ctx.restore();
}
function drawBrand() {
  if (typeof toyOn === 'function' && toyOn()) return drawToyBrand();
  const x = HL.x, y = 220, name = S.spec.brand || 'theo6k', st = S.spec.brandStyle || 'shirt', acc = S.accent;
  ctx.save(); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  if (st === 'pill') {   // frosted pill with a live dot and a small strapline
    font(800, 30, 'Inter', '-0.5px'); const tw = ctx.measureText(name).width;
    ctx.fillStyle = 'rgba(255,255,255,0.1)'; rrect(x - 6, y - 40, tw + 92, 58, 29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; rrect(x - 6, y - 40, tw + 92, 58, 29); ctx.stroke();
    ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(x + 24, y - 11, 9, 0, 7); ctx.fill();
    ctx.fillStyle = '#f4f2ec'; ctx.fillText(name, x + 46, y);
    font(600, 16, 'Mono', '4px'); ctx.fillStyle = '#8b919c'; ctx.fillText('FOOTBALL STORIES', x + tw + 104, y - 3);
  } else if (st === 'ball') {   // a football as the "o", bold italic wordmark with an accent underline
    font(900, 40, 'Inter', '-1px'); ctx.fillStyle = '#f4f2ec';
    ctx.save(); ctx.translate(x, y); ctx.transform(1, 0, -0.18, 1, 0, 0);
    const pre = name.slice(0, name.indexOf('o')), post = name.slice(name.indexOf('o') + 1);
    ctx.fillText(pre.toUpperCase(), 0, 0); let w = ctx.measureText(pre.toUpperCase()).width;
    drawBall(w + 19, -14, 16); w += 40; ctx.fillStyle = '#f4f2ec'; ctx.fillText(post.toUpperCase(), w, 0); w += ctx.measureText(post.toUpperCase()).width;
    ctx.fillStyle = acc; ctx.fillRect(0, 10, w, 5);
    ctx.restore();
  } else if (st === 'shirt') {   // a shirt badge carrying the 6, then the name
    drawBrandShirt(x + 28, y - 14, 62);
    font(800, 34, 'Inter', '-0.5px'); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#f4f2ec'; ctx.fillText(name, x + 66, y);
  } else if (st === 'scoreboard') {   // broadcast score-bug: THEO | 6K with a live tab
    const h = 54, segs = [['THEO', '#141820', '#f4f2ec'], ['6K', acc, '#0d1016']];
    let cx = x; font(800, 28, 'Mono', '2px');
    for (const [t, bg, fg] of segs) { const w = ctx.measureText(t).width + 36; ctx.fillStyle = bg; ctx.fillRect(cx, y - 40, w, h); ctx.fillStyle = fg; ctx.fillText(t, cx + 18, y - 3); cx += w; }
    ctx.fillStyle = '#d6283b'; ctx.fillRect(cx, y - 40, 86, h); ctx.fillStyle = '#fff'; font(800, 18, 'Mono', '2px');
    ctx.beginPath(); ctx.arc(cx + 18, y - 13, 6, 0, 7); ctx.fill(); ctx.fillText('LIVE', cx + 30, y - 6);
  } else if (st === 'marker') {   // hand-drawn tactics-board marker, circled
    font(400, 46, 'Marker'); const tw = ctx.measureText(name).width;
    ctx.fillStyle = '#f4f2ec'; ctx.fillText(name, x + 8, y);
    ctx.strokeStyle = acc; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x + 8 + tw / 2, y - 16, tw / 2 + 26, 36, -0.04, 0.15, Math.PI * 2 - 0.1); ctx.stroke();
  } else {   // classic: accent tile with a target, mono wordmark
    rrect(x, y - 30, 40, 40, 10); ctx.fillStyle = acc; ctx.fill();
    ctx.fillStyle = '#0d1016'; ctx.beginPath(); ctx.arc(x + 20, y - 10, 9, 0, 7); ctx.fill();
    ctx.fillStyle = acc; ctx.beginPath(); ctx.arc(x + 20, y - 10, 3.2, 0, 7); ctx.fill();
    font(700, 26, 'Mono', '1px'); ctx.fillStyle = '#d6dae1'; ctx.fillText(name, x + 54, y);
  }
  ctx.restore();
}

// ---------- cards ----------
const GOLD = ['#fff4c9', '#f1c453', '#b77d16'];
function cardY(c) {
  const y = c.y != null ? c.y : { top: 0.4, mid: 0.47, center: 0.55, low: 0.8 }[c.pos || 'mid'] * H;
  // Cards never sit on the headline (user: the date and points cards overlapped a two-line headline):
  // measure the card's real top edge once and push it down to leave a clear gap under the headline.
  if (S.hlBottom == null || NO_CLEAR.has(c.type) || c.clear === false) return y;
  const top = cardTop(c, y);
  return top == null || top > 900 ? y : Math.max(y, S.hlBottom + 56 + top);
}
const NO_CLEAR = new Set(['simhud', 'crown', 'ball', 'ballpath', 'vehicle', 'pen', 'flytext', 'redcard', 'comments', 'shotmap', 'speedlines']);
let probeCtx = null;
function cardTop(c, y) {   // distance from the card's centre line up to its highest drawn pixel, in its settled state
  if (c._top !== undefined && c._topY === y) return c._top;
  c._topY = y; c._top = null;
  const fn = CARDS[c.type]; if (!fn) return null;
  if (!probeCtx) { const pc = document.createElement('canvas'); pc.width = W; pc.height = H; probeCtx = pc.getContext('2d', { willReadFrequently: true }); }
  const saved = ctx, savedHL = S.hlBottom; ctx = probeCtx; S.hlBottom = null;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
  const ct = c.hideT != null ? Math.max(0.5, Math.min(2.5, c.hideT - 0.05)) : 2.5;
  try { ctx.save(); fn(c, ct, W / 2 + (c.shiftX || 0), y, 0); ctx.restore(); } catch (e) { /* a card that can't draw offscreen just isn't moved */ }
  ctx = saved; S.hlBottom = savedHL;
  const rows = Math.max(1, Math.min(H, Math.floor(y))), d = probeCtx.getImageData(0, 0, W, rows).data;
  for (let yy = 0; yy < rows; yy++) for (let x = 0; x < W; x += 3) if (d[(yy * W + x) * 4 + 3] > 40) { c._top = y - yy; return c._top; }
  return c._top;
}
function cardBox(cx, cy, w, h, label) {
  rrect(cx - w / 2, cy - h / 2, w, h, 22);
  ctx.fillStyle = 'rgba(12,14,20,0.86)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.stroke();
  if (label) {   // the label shrinks (size, then letter spacing) until it fits inside the card with a margin: a long label used to run past both edges
    const t = label.toUpperCase(); let z = 21, ls = 5; font(500, z, 'Mono', ls + 'px');
    while (ctx.measureText(t).width > w - 70 && z > 13) { z -= 1; ls = Math.max(1.5, ls - 0.6); font(500, z, 'Mono', ls + 'px'); }
    ctx.fillStyle = '#8d94a1'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(t, cx, cy - h / 2 + 46);
  }
}
function fmt(v, c) {
  const d = c.decimals || 0;
  let s = v.toFixed(d);
  if (c.comma) s = Number(s).toLocaleString('en-GB', { minimumFractionDigits: d, maximumFractionDigits: d });
  return (c.prefix || '') + s + (c.suffix || '');
}
function countVal(c, ct, start = 0.35, dur = 1.4) {
  return (c.from || 0) + ((c.value || 0) - (c.from || 0)) * eOut(pr(ct, start, dur));
}
function digitCell(x, y, w, h, v, place) {
  rrect(x, y, w, h, 10); ctx.fillStyle = '#1c2029'; ctx.fill();
  const dv = v / place, d = Math.floor(dv) % 10;
  let frac;
  if (place === 1) frac = dv - Math.floor(dv);
  else { const lower = v % place; frac = Math.max(0, lower - (place - 1)); }
  ctx.save();
  rrect(x, y, w, h, 10); ctx.clip();
  ctx.fillStyle = '#f4f2ec'; font(800, h * 0.68, 'Inter', '0px');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(d), x + w / 2, y + h / 2 + 4 - frac * h);
  ctx.fillText(String((d + 1) % 10), x + w / 2, y + h / 2 + 4 + h - frac * h);
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(x, y + h / 2 - 1, w, 2);
}

const CARDS = {
  flip(c, ct, cx, cy) {
    const cw = 100, ch = 136, g = 10, gg = 56;
    const widths = c.groups.map(gr => gr.digits * cw + (gr.digits - 1) * g);
    let total = widths.reduce((a, b) => a + b, 0) + gg * (c.groups.length - 1);
    if (c.side) total += 170;
    const bw = total + 100, bh = 320;
    cardBox(cx, cy, bw, bh, c.label);
    let x = cx - total / 2;
    const y = cy - ch / 2 + 10;
    c.groups.forEach((gr, i) => {
      const v = countVal({ value: gr.value, from: gr.from }, ct, 0.35 + i * 0.25, 1.5);
      for (let k = 0; k < gr.digits; k++) digitCell(x + k * (cw + g), y, cw, ch, v, Math.pow(10, gr.digits - 1 - k));
      font(500, 21, 'Mono', '5px'); ctx.fillStyle = '#8d94a1'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(gr.label.toUpperCase(), x + widths[i] / 2, y + ch + 44);
      x += widths[i] + gg;
    });
    if (c.side) {
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x - gg + 30, y - 6, 2, ch + 12);
      const sx = x - gg + 30 + 85;
      ctx.textAlign = 'center';
      font(500, 22, 'Mono', '4px'); ctx.fillStyle = '#8d94a1';
      ctx.fillText(c.side.top || '', sx, y + 26);
      font(800, 58, 'Inter', '0px'); ctx.fillStyle = '#f4f2ec';
      ctx.fillText(c.side.big || '', sx, y + 92);
      font(500, 22, 'Mono', '4px'); ctx.fillStyle = '#8d94a1';
      ctx.fillText(c.side.bottom || '', sx, y + 132);
    }
  },
  big(c, ct, cx, cy) {
    const v = countVal(c, ct, 0.25, c.countDur || 1.3);
    const pop = 1 + 0.06 * Math.sin(Math.PI * pr(ct, 0.25 + (c.countDur || 1.3), 0.35));
    const size = c.size || 260;
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(pop, pop);
    font(800, size, 'Inter', '-6px');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const gold = c.style !== 'accent';
    const g = ctx.createLinearGradient(0, -size * 0.45, 0, size * 0.45);
    if (gold) { g.addColorStop(0, GOLD[0]); g.addColorStop(0.5, GOLD[1]); g.addColorStop(1, GOLD[2]); }
    else { g.addColorStop(0, shade(S.accent, 0.5)); g.addColorStop(1, S.accent); }
    ctx.shadowColor = gold ? 'rgba(241,196,83,0.45)' : rgba(S.accent, 0.45); ctx.shadowBlur = 50;
    ctx.fillStyle = g;
    ctx.fillText(fmt(v, c), 0, 0);
    ctx.restore();
    if (c.label && c.labelPill) {   // the label on a dark pill, for busy backgrounds
      font(700, 32, 'Inter'); const lw = ctx.measureText(c.label).width + 56, ly = cy + size * 0.55 + 22; ctx.fillStyle = 'rgba(8,11,20,.86)'; rrect(cx - lw / 2, ly - 31, lw, 62, 31); ctx.fill();
      ctx.fillStyle = '#f4f2ec'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.label, cx, ly + 2);
    } else if (c.label) {
      font(600, 24, 'Mono', '6px'); ctx.fillStyle = '#c3c8d1'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(c.label.toUpperCase(), cx, cy + size * 0.55 + 20);
    }
  },
  vs(c, ct, cx, cy) {
    const n = c.items.length, colW = c.colW || 280, bw = colW * n + 60, bh = 330;
    cardBox(cx, cy, bw, bh, c.label);
    c.items.forEach((it, i) => {
      const x = cx - (colW * n) / 2 + colW * (i + 0.5);
      const v = countVal(it, ct, 0.35 + i * 0.3, 1.2);
      font(800, c.size || 140, 'Inter', '-3px'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = it.accent ? S.accent : '#f4f2ec';
      ctx.fillText(fmt(v, it), x, cy + 62);
      font(500, 21, 'Mono', '5px'); ctx.fillStyle = '#8d94a1';
      ctx.fillText(it.label.toUpperCase(), x, cy + 118);
    });
  },
  table(c, ct, cx, cy) {
    if (c.scale && !c._scaling) { ctx.save(); ctx.translate(cx, cy); ctx.scale(c.scale, c.scale); c._scaling = true; try { CARDS.table(c, ct, 0, 0); } finally { c._scaling = false; ctx.restore(); } return; }
    const rows = c.rows, rh = 78, bw = 780, bh = 110 + rows.length * rh;
    cardBox(cx, cy, bw, bh, c.label);
    const top = cy - bh / 2 + 82;
    const mk = c.moveT != null ? ease(pr(ct, c.moveT, 0.9)) : 1;   // table climb: rows slide from fromRow to their place
    rows.forEach((r, i) => {
      const a = eOut(pr(ct, 0.25 + i * 0.12, 0.4)), slot = r.fromRow != null ? lerp(r.fromRow, i, mk) : i;
      ctx.save(); ctx.globalAlpha *= a;
      const y = top + slot * rh + rh / 2 + (1 - a) * 20, x0 = cx - bw / 2 + 50;
      if (r.highlight && r.fromRow != null && mk > 0 && mk < 1) { ctx.save(); ctx.globalAlpha *= 0.35 * Math.sin(Math.PI * mk); ctx.fillStyle = S.accent; rrect(cx - bw / 2 + 16, y - rh / 2 + 6, bw - 32, rh - 12, 14); ctx.fill(); ctx.restore(); }
      font(500, 26, 'Mono', '0px'); ctx.fillStyle = '#6f7684'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(String(r.fromPos != null && mk < 0.5 ? r.fromPos : r.pos), x0, y);
      drawShirtIcon(x0 + 70, y, 46, r.color || '#888', r.color2);
      font(700, 30, 'Mono', '3px'); ctx.fillStyle = '#eef0f3';
      ctx.fillText(r.name.toUpperCase(), x0 + 115, y);
      const v = c.moveT != null && r.from != null ? lerp(r.from, r.pts, mk) : countVal({ value: r.pts, from: r.from || 0 }, ct, 0.5, 1.3);
      font(800, 52, 'Inter', '0px'); ctx.textAlign = 'right';
      ctx.fillStyle = r.highlight ? S.accent : '#eef0f3';
      if (r.pts !== '' && r.pts != null) ctx.fillText(String(Math.round(v)), cx + bw / 2 - 50, y + 2);   // pts: "" = a table without points (positions only)
      ctx.restore();
    });
    if (c.pill) {
      const k = pr(ct, c.moveT != null ? c.moveT + 1.0 : 1.9, 0.35), s = k > 0 ? eBack(k) : 0;
      if (s > 0) {
        const px = cx + bw / 2 - 200, py = top + (c.pillRow != null ? c.pillRow : 0.5) * rh + rh / 2;
        ctx.save(); ctx.translate(px, py); ctx.scale(s, s);
        rrect(-56, -28, 112, 56, 28); ctx.fillStyle = S.accent; ctx.fill();
        font(800, 32, 'Inter', '0px'); ctx.fillStyle = '#0d1016'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(c.pill, 0, 2);
        ctx.restore();
      }
    }
  },
  dots(c, ct, cx, cy) {
    const states = c.states || Array.from({ length: c.n }, (_, i) => (i < (c.filled != null ? c.filled : c.n) ? 'hit' : 'empty'));
    const per = Math.min(states.length, 10), rowsN = Math.ceil(states.length / per), sp = 70;
    const bw = Math.max(per * sp + 100, 640), bh = 210 + rowsN * sp;
    cardBox(cx, cy, bw, bh, c.label);
    const step = c.step || 0.17;
    states.forEach((st, i) => {
      const col = i % per, row = Math.floor(i / per);
      const x = cx - (per - 1) * sp / 2 + col * sp, y = cy - bh / 2 + 110 + row * sp;
      const k = pr(ct, 0.4 + i * step, 0.25), s = st === 'empty' ? 0 : eBack(k);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.arc(x, y, 24, 0, 7); ctx.stroke();
      if (s > 0) {
        ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
        if (st === 'miss') {
          ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(10, 10); ctx.moveTo(10, -10); ctx.lineTo(-10, 10); ctx.stroke();
        } else {
          ctx.fillStyle = S.accent; ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.fill();
        }
        ctx.restore();
      }
    });
    const hits = states.filter(s => s === 'hit').length;
    const shown = states.slice(0, Math.floor(clamp((ct - 0.4) / step + 1, 0, states.length))).filter(s => s === 'hit').length;
    font(800, 54, 'Inter', '0px'); ctx.fillStyle = S.accent; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(c.counter === false ? hits : shown), cx, cy + bh / 2 - 62);
    if (c.caption) {
      font(500, 21, 'Mono', '5px'); ctx.fillStyle = '#8d94a1';
      ctx.fillText(c.caption.toUpperCase(), cx, cy + bh / 2 - 26);
    }
  },
  bars(c, ct, cx, cy) {
    const rows = c.rows, rh = 96, bw = 820, bh = 110 + rows.length * rh;
    cardBox(cx, cy, bw, bh, c.label);
    const max = c.max || Math.max(...rows.map(r => r.value));
    // the name column fits the longest name (a fixed 200 px let "MAVROPANOS" run into its bar); past 300 px the names shrink instead
    let nz = 28; font(700, nz, 'Mono', '3px'); const longest = () => Math.max(...rows.map(r => ctx.measureText(r.name.toUpperCase()).width));
    while (longest() > 300 && nz > 18) { nz -= 1; font(700, nz, 'Mono', '3px'); }
    const nameW = Math.max(200, Math.ceil(longest()) + 28);
    const x0 = cx - bw / 2 + 50, trackX = x0 + nameW, trackW = bw - 100 - nameW - 110;
    rows.forEach((r, i) => {
      const y = cy - bh / 2 + 100 + i * rh + rh / 2;
      const k = eOut(pr(ct, 0.4 + i * 0.35, 1.3));
      font(700, nz, 'Mono', '3px'); ctx.fillStyle = '#eef0f3'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(r.name.toUpperCase(), x0, y);
      rrect(trackX, y - 20, trackW, 40, 20); ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
      const w = Math.max(40, trackW * (r.value / max) * k);
      rrect(trackX, y - 20, w, 40, 20); ctx.fillStyle = r.accent ? S.accent : (r.color || '#d6dae1'); ctx.fill();
      font(800, 46, 'Inter', '0px'); ctx.textAlign = 'right';
      ctx.fillStyle = r.accent ? S.accent : '#eef0f3';
      ctx.fillText(fmt(r.value * k, r), cx + bw / 2 - 45, y + 2);
    });
  },
  orb(c, ct, cx, cy) {
    const r = c.radius || 200, v = countVal(c, ct, 0.3, 1.8), lvl = v / 100;
    ctx.save();
    ctx.shadowColor = 'rgba(241,196,83,0.5)'; ctx.shadowBlur = 60;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = '#2a1d08'; ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();
    const surf = cy + r - 2 * r * lvl;
    const g = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    g.addColorStop(0, GOLD[0]); g.addColorStop(0.45, GOLD[1]); g.addColorStop(1, GOLD[2]);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(cx - r, cy + r);
    for (let x = -r; x <= r; x += 8) ctx.lineTo(cx + x, surf + Math.sin(x / 28 + ct * 4) * 7);
    ctx.lineTo(cx + r, cy + r); ctx.closePath(); ctx.fill();
    const hl = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, 0, cx - r * 0.4, cy - r * 0.45, r * 0.9);
    hl.addColorStop(0, 'rgba(255,255,255,0.35)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
    ctx.restore();
    ctx.lineWidth = 4; ctx.strokeStyle = '#e8bb4a'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    font(800, r * 0.62, 'Inter', '-3px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fffaf0'; ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 16;
    ctx.fillText(fmt(v, { suffix: '%', ...c }), cx, cy + 6);
    ctx.shadowBlur = 0;
    if (c.label) {
      font(600, 22, 'Mono', '6px'); ctx.fillStyle = '#e8bb4a'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(c.label.toUpperCase(), cx, cy + r + 60);
    }
  },
};
function drawShirtIcon(x, y, s, c1, c2) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = c1;
  ctx.beginPath();
  ctx.moveTo(-s * 0.18, -s * 0.4); ctx.lineTo(-s * 0.5, -s * 0.22); ctx.lineTo(-s * 0.4, 0); ctx.lineTo(-s * 0.3, -s * 0.06);
  ctx.lineTo(-s * 0.3, s * 0.42); ctx.lineTo(s * 0.3, s * 0.42); ctx.lineTo(s * 0.3, -s * 0.06); ctx.lineTo(s * 0.4, 0);
  ctx.lineTo(s * 0.5, -s * 0.22); ctx.lineTo(s * 0.18, -s * 0.4); ctx.quadraticCurveTo(0, -s * 0.25, -s * 0.18, -s * 0.4);
  ctx.fill();
  if (c2) { ctx.fillStyle = c2; ctx.fillRect(-s * 0.3, -s * 0.06, s * 0.6, s * 0.08); }
  ctx.restore();
}

const ballK = () => (S.spec && S.spec.ballScale) || 1;   // spec "ballScale": a bigger ball in the world (resting, shots, dribbled) so it can be followed in a portrait frame
function drawBall(x, y, r) {
  ctx.fillStyle = '#f4f4f2'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.fillStyle = '#1d1d22'; ctx.beginPath(); ctx.arc(x, y, r * 0.32, 0, 7); ctx.fill();
  for (let a = 0; a < 5; a++) {
    const an = a * 1.2566 - 1.57;
    ctx.beginPath(); ctx.arc(x + Math.cos(an) * r * 0.78, y + Math.sin(an) * r * 0.78, r * 0.2, 0, 7); ctx.fill();
  }
}
const ballPtsCache = new Map();
function ballPoints(text, size, step) {
  const key = text + '|' + size + '|' + step;
  if (ballPtsCache.has(key)) return ballPtsCache.get(key);
  const oc = document.createElement('canvas'), c2 = oc.getContext('2d');
  c2.font = `800 ${size}px Inter`;
  const w = Math.ceil(c2.measureText(text).width) + 20, h = Math.ceil(size * 1.1);
  oc.width = w; oc.height = h;
  c2.font = `800 ${size}px Inter`; c2.textBaseline = 'middle'; c2.fillStyle = '#fff';
  c2.fillText(text, 10, h / 2);
  const data = c2.getImageData(0, 0, w, h).data, pts = [];
  for (let y = step / 2; y < h; y += step) for (let x = step / 2; x < w; x += step) {
    if (data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 140) pts.push([x - w / 2, y - h / 2]);
  }
  ballPtsCache.set(key, pts);
  return pts;
}
// Props stand on (x, b) and are s px tall.
function drawProp(kind, x, b, s, text) {
  ctx.save();
  if (kind === 'cup') {
    const w = s / 1.69;
    drawTrophy(x, b - 0.57 * w, w / 0.2);
  } else if (kind === 'worldcup') {
    ctx.fillStyle = goldGrad(x - 0.22 * s, x + 0.22 * s);
    ctx.fillRect(x - 0.2 * s, b - 0.18 * s, 0.4 * s, 0.18 * s);
    ctx.fillStyle = '#2e7d4f';
    ctx.fillRect(x - 0.2 * s, b - 0.15 * s, 0.4 * s, 0.03 * s); ctx.fillRect(x - 0.2 * s, b - 0.08 * s, 0.4 * s, 0.03 * s);
    ctx.fillStyle = goldGrad(x - 0.22 * s, x + 0.22 * s);
    ctx.beginPath();
    ctx.moveTo(x - 0.17 * s, b - 0.18 * s);
    ctx.bezierCurveTo(x - 0.06 * s, b - 0.35 * s, x - 0.06 * s, b - 0.5 * s, x - 0.2 * s, b - 0.72 * s);
    ctx.lineTo(x + 0.2 * s, b - 0.72 * s);
    ctx.bezierCurveTo(x + 0.06 * s, b - 0.5 * s, x + 0.06 * s, b - 0.35 * s, x + 0.17 * s, b - 0.18 * s);
    ctx.closePath(); ctx.fill();
    const g = ctx.createRadialGradient(x - 0.06 * s, b - 0.88 * s, 0, x, b - 0.83 * s, 0.18 * s);
    g.addColorStop(0, '#fff3c4'); g.addColorStop(0.6, '#f1c453'); g.addColorStop(1, '#9a6a12');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, b - 0.83 * s, 0.17 * s, 0, 7); ctx.fill();
  } else if (kind === 'ball') {
    const r = 0.4 * s, cy = b - 0.55 * s;
    ctx.fillStyle = goldGrad(x - 0.15 * s, x + 0.15 * s); ctx.fillRect(x - 0.13 * s, b - 0.16 * s, 0.26 * s, 0.16 * s);
    const g = ctx.createRadialGradient(x - r * 0.35, cy - r * 0.4, 0, x, cy, r);
    g.addColorStop(0, '#fff6cf'); g.addColorStop(0.55, '#f1c453'); g.addColorStop(1, '#8a5c10');
    ctx.shadowColor = 'rgba(241,196,83,0.55)'; ctx.shadowBlur = 50;
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, cy, r, 0, 7); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(120,80,10,0.5)'; ctx.lineWidth = 2;
    for (const e of [0.35, 0.75]) { ctx.beginPath(); ctx.ellipse(x, cy, r * e, r, 0, 0, 7); ctx.stroke(); }
    ctx.beginPath(); ctx.ellipse(x, cy, r, r * 0.35, 0, 0, 7); ctx.stroke();
    if (text) {
      font(800, r * 1.1, 'Inter', '0px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fffaf0'; ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 14;
      ctx.fillText(text, x, cy + 6);
    }
  } else if (kind === 'ballondor') {
    // The real trophy's shape: a gold ball with engraved panel seams, held by a short collar on a tapered gold pedestal.
    const r = 0.36 * s, baseH = 0.36 * s, cy = b - baseH - r * 0.92;
    const bw0 = 0.36 * s, bw1 = 0.2 * s;   // pedestal: wide foot, narrow top
    const pg = ctx.createLinearGradient(x - bw0, 0, x + bw0, 0);
    pg.addColorStop(0, '#7a520e'); pg.addColorStop(0.35, '#e9b949'); pg.addColorStop(0.55, '#fff0b8'); pg.addColorStop(1, '#8a5c10');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.moveTo(x - bw0, b); ctx.lineTo(x + bw0, b); ctx.lineTo(x + bw1, b - baseH); ctx.lineTo(x - bw1, b - baseH); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(60,38,6,0.55)'; ctx.fillRect(x - bw0, b - 0.05 * s, bw0 * 2, 0.05 * s);              // foot plinth
    ctx.fillStyle = 'rgba(60,38,6,0.35)'; ctx.fillRect(x - bw1 * 1.35, b - baseH * 0.62, bw1 * 2.7, 0.018 * s);   // engraved line
    if (s > 90) { font(700, Math.max(7, 0.045 * s), 'Inter', `${0.01 * s}px`); ctx.fillStyle = 'rgba(70,45,8,0.75)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText("BALLON D'OR", x, b - baseH * 0.38); }
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(x, b - baseH, bw1 * 1.05, 0.03 * s, 0, 0, 7); ctx.fill();   // collar
    // the ball
    const g = ctx.createRadialGradient(x - r * 0.4, cy - r * 0.45, r * 0.05, x, cy, r);
    g.addColorStop(0, '#fff7d6'); g.addColorStop(0.35, '#f3cc62'); g.addColorStop(0.8, '#b98219'); g.addColorStop(1, '#6e4609');
    ctx.shadowColor = 'rgba(241,196,83,0.55)'; ctx.shadowBlur = 0.3 * s;
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, cy, r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    // engraved panels: a pentagon facing us, seams running out to the edge, and the next ring of panels
    ctx.save(); ctx.beginPath(); ctx.arc(x, cy, r, 0, 7); ctx.clip();
    ctx.strokeStyle = 'rgba(95,60,8,0.75)'; ctx.lineWidth = Math.max(1, 0.012 * s); ctx.lineJoin = 'round';
    const P = (rr, a0) => [...Array(5)].map((_, i) => [x + Math.cos(a0 + i * 1.2566) * rr, cy + Math.sin(a0 + i * 1.2566) * rr]);
    const inner = P(r * 0.3, -Math.PI / 2 + 0.15), outer = P(r * 0.78, -Math.PI / 2 + 0.15 + 0.628);
    ctx.beginPath(); inner.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); ctx.stroke();
    inner.forEach(([px, py], i) => { const a = -Math.PI / 2 + 0.15 + i * 1.2566; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x + Math.cos(a) * r * 0.58, cy + Math.sin(a) * r * 0.58); ctx.stroke(); });
    inner.forEach((_, i) => {   // hexagon edges between the seams
      const a = -Math.PI / 2 + 0.15 + i * 1.2566, a2 = a + 1.2566, m = [x + Math.cos(a) * r * 0.58, cy + Math.sin(a) * r * 0.58], m2 = [x + Math.cos(a2) * r * 0.58, cy + Math.sin(a2) * r * 0.58], o = outer[i];
      ctx.beginPath(); ctx.moveTo(...m); ctx.lineTo(...o); ctx.lineTo(...m2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(...o); ctx.lineTo(x + Math.cos(a + 0.628) * r * 1.05, cy + Math.sin(a + 0.628) * r * 1.05); ctx.stroke();
    });
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,240,0.55)'; ctx.beginPath(); ctx.ellipse(x - r * 0.38, cy - r * 0.45, r * 0.18, r * 0.1, -0.6, 0, 7); ctx.fill();   // shine
    if (text) {
      font(800, r * 1.0, 'Inter', '0px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fffaf0'; ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 14; ctx.fillText(text, x, cy + 6);
    }
  } else if (kind === 'boot') {
    const P = [[-0.45, 0], [0.5, 0], [0.56, -0.08], [0.35, -0.18], [0.1, -0.22], [-0.05, -0.42], [-0.4, -0.45], [-0.47, -0.3]];
    ctx.fillStyle = goldGrad(x - 0.5 * s, x + 0.5 * s);
    ctx.shadowColor = 'rgba(241,196,83,0.45)'; ctx.shadowBlur = 40;
    ctx.beginPath(); P.forEach(([px, py], i) => (i ? ctx.lineTo(x + px * s, b + py * s) : ctx.moveTo(x + px * s, b + py * s))); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#7a520e';
    for (const sx of [-0.35, -0.2, 0.15, 0.3, 0.42]) ctx.fillRect(x + sx * s, b, 0.05 * s, 0.04 * s);
  }
  ctx.restore();
}
Object.assign(CARDS, {
  ballnumber(c, ct, cx, cy, ek) {
    const size = c.size || 380, step = c.step || 24, r = step * 0.6, R = rng(5);
    for (const [px, py] of ballPoints(String(c.text), size, step)) {
      const sx = (R() - 0.5) * W * 1.6, sy = (R() - 0.5) * H * 0.8 - 200, d = R() * 0.7, ang = R() * 6.28, sp = 200 + R() * 400;
      const k = eOut(pr(ct, 0.1 + d, 0.8));
      if (k <= 0) continue;
      let x = lerp(cx + sx, cx + px, k), y = lerp(cy + sy, cy + py, k);
      if (ek > 0) { x += Math.cos(ang) * sp * ek; y += Math.sin(ang) * sp * ek + 300 * ek * ek; }
      ctx.save(); ctx.globalAlpha *= Math.min(1, k * 1.5) * (1 - ek); drawBall(x, y, r); ctx.restore();
    }
    if (c.label) {
      let txt = c.label;
      if (c.count != null) txt = txt.replace('{n}', Math.round(countVal({ value: c.count, from: c.countFrom || 0 }, ct, 0.3, 1.6)));
      ctx.save(); ctx.globalAlpha *= (1 - ek) * eOut(pr(ct, 0.3, 0.4));
      font(600, 22, 'Mono', '5px'); ctx.fillStyle = '#e2d3ad'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(txt.toUpperCase(), cx, cy + size * 0.5 + 34);
      ctx.restore();
    }
  },
  balls(c, ct, cx, cy) {
    const r = c.r || 20, sp = r * 2.5, per = Math.min(c.n, c.per || 12), rows = Math.ceil(c.n / per);
    for (let i = 0; i < c.n; i++) {
      const k = pr(ct, 0.3 + i * (c.step || 0.12), 0.3);
      if (k <= 0) continue;
      const col = i % per, row = Math.floor(i / per), s = eBack(k);
      const x = cx - (per - 1) * sp / 2 + col * sp, y = cy - (rows - 1) * sp / 2 + row * sp;
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); drawBall(0, 0, r); ctx.restore();
    }
    if (c.label) {
      font(600, 22, 'Mono', '5px'); ctx.fillStyle = '#e2d3ad'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(c.label.toUpperCase(), cx, cy + rows * sp / 2 + 36);
    }
  },
  ruler(c, ct, cx, cy) {
    const w = c.width || 700, x0 = cx - w / 2, X = v => x0 + w * (v - c.min) / (c.max - c.min);
    const g = eOut(pr(ct, 0.1, 0.7));
    if (c.panel !== false) {
      rrect(x0 - 70, cy - 170, w + 140, 330, 24);
      ctx.fillStyle = 'rgba(14,7,8,0.72)'; ctx.fill();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    if (c.style === 'dots') {
      const n = c.n || 36;
      ctx.lineWidth = 2.5; ctx.strokeStyle = '#d9b45a';
      for (let i = 0; i < n && i / (n - 1) <= g; i++) { ctx.beginPath(); ctx.arc(lerp(x0, x0 + w, i / (n - 1)), cy, 7, 0, 7); ctx.stroke(); }
    } else {
      rrect(x0, cy - 9, Math.max(18, w * g), 18, 9); ctx.fillStyle = goldGrad(x0, x0 + w); ctx.fill();
    }
    const step = c.step || 1;
    font(500, 19, 'Mono', '2px'); ctx.fillStyle = '#b9a881';
    for (let v = c.min; v <= c.max + 1e-9; v += step) {
      const x = X(v);
      if (x > x0 + w * g + 1) break;
      ctx.fillRect(x - 1, cy + 12, 2, 12);
      ctx.fillText(c.fmt ? c.fmt.replace('{v}', v) : String(v), x, cy + 50);
    }
    (c.markers || []).forEach((m, i) => {
      const k = eOut(pr(ct, m.t != null ? m.t : 0.8 + i * 0.5, 0.4));   // markers can land on their words (at)
      if (k <= 0) return;
      const x = X(m.value), up = m.side !== 'below', len = (m.len || 80) * k, col = m.accent ? S.accent : '#e7eaef';
      ctx.save(); ctx.globalAlpha *= k;
      ctx.fillStyle = col; ctx.fillRect(x - 1.5, up ? cy - len : cy, 3, len);
      ctx.beginPath(); ctx.arc(x, cy, 10, 0, 7); ctx.fill();
      font(600, 20, 'Mono', '3px');
      const lines = String(m.label).toUpperCase().split('\n');
      const tw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 28, th = 22 + lines.length * 26;
      const by = up ? cy - len - th : cy + len;
      const bx = clamp(x - tw / 2, 20, W - 20 - tw);
      rrect(bx, by, tw, th, 10); ctx.fillStyle = 'rgba(12,8,8,0.88)'; ctx.fill();
      ctx.strokeStyle = rgba(m.accent ? S.accent : '#ffffff', 0.35); ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = col;
      lines.forEach((l, li) => ctx.fillText(l, bx + tw / 2, by + 36 + li * 26));
      ctx.restore();
    });
    if (c.bracket) {
      const bk = c.bracket, k = eOut(pr(ct, 0.8 + (c.markers || []).length * 0.5, 0.5));
      if (k > 0) {
        const xa = X(bk.from), xb = lerp(xa, X(bk.to), k), y = cy + (bk.y || 40);
        ctx.strokeStyle = S.accent; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(xa, y - 12); ctx.lineTo(xa, y); ctx.lineTo(xb, y); ctx.lineTo(xb, y - 12); ctx.stroke();
        font(700, 22, 'Mono', '3px'); ctx.fillStyle = S.accent;
        ctx.globalAlpha *= pr(ct, 1.3 + (c.markers || []).length * 0.5, 0.3);
        ctx.fillText(bk.label.toUpperCase(), (xa + X(bk.to)) / 2, y + 34);
      }
    }
    for (const [lbl, x] of [[c.left, x0], [c.right, x0 + w]]) {
      if (!lbl) continue;
      font(700, 20, 'Mono', '3px'); ctx.fillStyle = '#e2d3ad';
      ctx.fillText(lbl.toUpperCase(), x, cy - 26);
    }
  },
  trophies(c, ct) {
    c.items.forEach((it, i) => {
      const k = eOut(pr(ct, 0.2 + i * (c.stagger != null ? c.stagger : 0.5), c.rise || 0.9));
      if (k <= 0) return;
      const x = (it.sx != null ? it.sx : 0.5) * W, base = c.floor || 1660, top = base - (it.h != null ? it.h : 420) * k, s = it.size || 170;
      if (it.h !== 0) {
        const g = ctx.createLinearGradient(x - 60, 0, x + 60, 0);
        g.addColorStop(0, '#140905'); g.addColorStop(0.5, '#3a2414'); g.addColorStop(1, '#140905');
        ctx.fillStyle = g; ctx.fillRect(x - 58, top, 116, base - top);
        ctx.fillStyle = goldGrad(x - 66, x + 66); ctx.fillRect(x - 66, top, 132, 12);
      }
      ctx.save(); ctx.globalAlpha *= k;
      drawProp(it.kind, x, top, s, it.text);
      if (it.label) {
        font(600, 20, 'Mono', '4px'); ctx.fillStyle = '#e2d3ad'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillText(it.label.toUpperCase(), x, top - s - 22);
      }
      ctx.restore();
    });
  },
  meter(c, ct, cx, cy) {
    const x = cx + (c.dx != null ? c.dx : 300), h = c.height || 620, bot = cy + h / 2, top = cy - h / 2, max = c.max;
    const v = countVal(c, ct, 0.4, c.countDur || 2.2), cell = h / max;
    rrect(x - 24, top - 10, 48, h + 20, 24); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 2; ctx.stroke();
    for (let j = 0; j < Math.floor(v); j++) drawBall(x, bot - (j + 0.5) * cell, Math.min(17, cell * 0.46));
    for (const m of c.markers || []) {
      const y = bot - m.value * cell;
      ctx.setLineDash([6, 6]); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 70, y); ctx.lineTo(x + 34, y); ctx.stroke(); ctx.setLineDash([]);
      font(600, 20, 'Mono', '3px'); ctx.fillStyle = '#e7eaef'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(`${m.label} ${m.value}`.toUpperCase(), x - 80, y);
    }
    font(800, 92, 'Inter', '-2px'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = goldGrad(x - 60, x + 60); ctx.fillText(String(Math.floor(v)), x, top - 30);
    if (c.icon) {
      const ix = cx + (c.icon.dx != null ? c.icon.dx : -250), iy = cy + (c.icon.dy || 60);
      drawProp(c.icon.kind, ix, iy, c.icon.size || 200);
      if (c.icon.label) {
        font(600, 20, 'Mono', '4px'); ctx.fillStyle = '#e2d3ad'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        String(c.icon.label).toUpperCase().split('\n').forEach((l, i) => ctx.fillText(l, ix, iy + 50 + i * 28));
      }
    }
  },
});
const FLAP_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function flapCell(x, y, w, h, oldC, newC, lt, active, seed) {
  const dur = 0.42;
  let ch = newC, squash = 1;
  if (oldC !== newC && lt < dur) {
    if (lt < 0) ch = oldC;
    else {
      const step = Math.floor(lt * 28);
      ch = FLAP_CHARS[(seed * 7 + step * 13) % FLAP_CHARS.length];
      squash = 0.75 + 0.25 * Math.abs(Math.cos((lt * 28 % 1) * Math.PI));
    }
  }
  rrect(x, y, w, h, 6); ctx.fillStyle = active ? '#1d2129' : '#14171e'; ctx.fill();
  if (ch && ch !== ' ') {
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2); ctx.scale(1, squash);
    font(700, h * 0.6, 'Mono', '0px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = active ? '#f6f3ea' : '#5d6472';
    ctx.fillText(ch, 0, 3);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(x, y + h / 2 - 1, w, 2);
}
function boardText(r, nc, vc, useFrom) {
  const v = useFrom && r.from != null ? r.from : (r.prefix || '') + String(r.value);
  return { name: String(r.name).toUpperCase().padEnd(nc).slice(0, nc), val: String(v).padStart(vc).slice(-vc) };
}
function boardFocus(c, ct) {
  if (c.focusPath) {
    let f = c.focusPath[0].row;
    for (let i = 1; i < c.focusPath.length; i++) {
      const b = c.focusPath[i];
      f = lerp(f, b.row, ease(pr(ct, b.t, 0.4)));
    }
    return f;
  }
  if (c.focus == null) return null;
  const from = c._prev && c._prev.focus != null ? c._prev.focus : c.focus;
  return lerp(from, c.focus, ease(pr(ct, 0.15, 0.45)));
}
CARDS.board = function (c, ct, cx, cy) {
  const nc = c.cols || 9, vc = c.vcols || 4, cw = c.cell || 54, chh = c.cellH || 76, g = 6, rg = 14, mid = 34;
  const iw = (nc + vc) * (cw + g) - g + mid, bw = iw + 70, bh = 108 + c.rows.length * (chh + rg) + 6;
  rrect(cx - bw / 2, cy - bh / 2, bw, bh, 22);
  ctx.fillStyle = 'rgba(10,12,17,0.9)'; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.stroke();
  if (c.label) {
    font(600, 21, 'Mono', '6px'); ctx.fillStyle = c.labelColor || S.accent; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(c.label.toUpperCase(), cx, cy - bh / 2 + 46);
  }
  const x0 = cx - iw / 2, y0 = cy - bh / 2 + 76;
  const f = boardFocus(c, ct);
  if (f != null) {
    ctx.save();
    rrect(x0 - 14, y0 + f * (chh + rg) - 8, iw + 28, chh + 16, 12);
    ctx.shadowColor = rgba(S.accent, 0.6); ctx.shadowBlur = 24;
    ctx.lineWidth = 3.5; ctx.strokeStyle = S.accent; ctx.stroke();
    ctx.restore();
  }
  c.rows.forEach((r, i) => {
    const y = y0 + i * (chh + rg), active = f != null && Math.abs(f - i) < 0.5;
    const pr0 = c._prev && c._prev.rows[i];
    const old = pr0 ? boardText(pr0, nc, vc, false) : { name: ' '.repeat(nc), val: ' '.repeat(vc) };
    const first = boardText(r, nc, vc, true), fin = boardText(r, nc, vc, false);
    const rowT = ct - 0.15 - i * 0.07;
    for (let j = 0; j < nc; j++) flapCell(x0 + j * (cw + g), y, cw, chh, old.name[j], first.name[j], rowT - j * 0.025, active, i * 31 + j);
    const vx = x0 + nc * (cw + g) + mid - g;
    const corr = r.from != null || r.strike;
    const swapAt = c.swapAt || 1.5;
    for (let j = 0; j < vc; j++) {
      const cx2 = vx + j * (cw + g), seed = i * 17 + j + 100;
      if (corr && ct - swapAt - j * 0.04 >= 0) {
        const before = r.from != null ? first.val : old.val;
        flapCell(cx2, y, cw, chh, before[j], fin.val[j], ct - swapAt - j * 0.04, active, seed);
      } else {
        flapCell(cx2, y, cw, chh, old.val[j], first.val[j], rowT - (nc + j) * 0.025, active, seed);
      }
    }
    if (corr) {
      const k = pr(ct, swapAt - 0.6, 0.3), fade = 1 - pr(ct, swapAt, 0.2);
      if (k > 0 && fade > 0) {
        ctx.save(); ctx.globalAlpha *= fade;
        ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(vx - 6, y + chh * 0.62); ctx.lineTo(vx - 6 + (vc * (cw + g) + 6) * k, y + chh * 0.38); ctx.stroke();
        ctx.restore();
      }
    }
    if (r.delta) {
      const k = pr(ct, swapAt + 0.35, 0.3);
      if (k > 0) {
        ctx.save(); ctx.translate(vx + vc * (cw + g) - 50, y - 4); ctx.scale(eBack(k), eBack(k));
        font(800, 26, 'Inter', '0px'); ctx.fillStyle = '#ff4d5e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(r.delta, 0, 0);
        ctx.restore();
      }
    }
  });
  if (c.caption) {
    const k = pr(ct, c.captionAt != null ? c.captionAt : 2.0, 0.35);
    if (k > 0) {
      ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - eOut(k)) * 14);
      font(700, 21, 'Mono', '4px');
      const tw = ctx.measureText(c.caption.toUpperCase()).width + 44, py = cy + bh / 2 + 34;
      rrect(cx - tw / 2, py - 22, tw, 44, 22); ctx.fillStyle = 'rgba(10,12,17,0.92)'; ctx.fill();
      ctx.strokeStyle = rgba(S.accent, 0.6); ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#f0e6c8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(c.caption.toUpperCase(), cx, py + 1);
      ctx.restore();
    }
  }
};
// Draws pen strokes marked layer "under" (e.g. a ring on the grass) before the players, so legs and cards sit on top.
function drawUnderPens() {
  const b = S.cur;
  if (!b) return;
  for (const it of b.cards) {
    const web = it.obj.type === 'passweb' || it.obj.type === 'varlines' || it.obj.type === 'puff';
    if (!web && (it.obj.type !== 'pen' || !it.obj.strokes.some(s => s.layer === 'under'))) continue;
    const ct = S.t - it.start;
    if (ct < 0 || (it.obj.hideT != null && ct >= it.obj.hideT)) continue;   // hideAt applies to grass layers too
    ctx.save();
    it.obj._under = true; CARDS[it.obj.type](it.obj, ct); it.obj._under = false;
    ctx.restore();
  }
}
// TV-analysis pen: marker strokes that draw themselves on over the shot (screen px, 1080x1920).
// strokes: [{kind: ellipse|arrow|line|x|text, t, dur, color, width, ...}]
function penPoints(s) {
  const R = rng(s.seed || 7), pts = [];
  if (s.kind === 'ellipse') {
    const turns = s.turns || 1.12, a0 = s.start != null ? s.start : -1.9;
    for (let i = 0; i <= 80 * turns; i++) {
      const a = a0 + i / 80 * Math.PI * 2, k = 1 + (R() - 0.5) * 0.03 + i * 0.0009;
      pts.push([s.cx + Math.cos(a) * s.rx * k, s.cy + Math.sin(a) * s.ry * k]);
    }
  } else if (s.kind === 'x') {
    const r = s.r || 60;
    return [[[s.cx - r, s.cy - r], [s.cx + r, s.cy + r]], [[s.cx + r, s.cy - r], [s.cx - r, s.cy + r]]];
  } else {
    const P = s.points, n = 40;
    for (let i = 0; i < P.length - 1; i++) {
      for (let j = 0; j < n; j++) {
        const u = j / n;
        if (P.length === 3) {
          const t = (i + u) / 2, a = P[0], b = P[1], c = P[2];
          pts.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1]]);
        } else pts.push([lerp(P[i][0], P[i + 1][0], u), lerp(P[i][1], P[i + 1][1], u)]);
      }
      if (P.length === 3) break;
    }
    pts.push(P[P.length - 1]);
  }
  return [pts];
}
function markerPath(pts, k, col, w, dash) {
  const m = Math.max(2, Math.floor(pts.length * k));
  for (const [pass, a, lw] of [[0, 0.5, w * 1.8], [1, 0.95, w]]) {
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = col; ctx.globalAlpha *= a; ctx.lineWidth = lw;
    if (pass === 0) { ctx.shadowColor = col; ctx.shadowBlur = 18; }
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); for (let i = 0; i < m; i++) i ? ctx.lineTo(...pts[i]) : ctx.moveTo(...pts[i]); ctx.stroke();
    ctx.restore();
  }
  return pts[m - 1];
}
function anchorStroke(s, a) {
  const P = ([dx, dy]) => [a.x + dx * a.u, a.y + dy * a.u];
  const o = { ...s };
  if (s.cx != null) [o.cx, o.cy] = P([s.cx, s.cy]);
  if (s.rx != null) { o.rx = s.rx * a.u; o.ry = s.ry * a.u; }
  if (s.r != null) o.r = s.r * a.u;
  if (s.points) o.points = s.points.map(P);
  if (s.x != null) [o.x, o.y] = P([s.x, s.y]);
  if (s.size != null && s.size < 5) o.size = s.size * a.u;   // anchored text: size in player-heights too
  return o;
}
CARDS.pen = function (c, ct) {
  const a = c.anchor != null ? S.anchors[c.anchor] : null;
  if (c.anchor != null && !a) return;
  for (const s0 of c.strokes) {
    if ((s0.layer === 'under') !== !!c._under) continue;
    const s = a ? anchorStroke(s0, a) : s0;
    const k = eOut(pr(ct, s.t || 0, s.dur || 0.6));
    if (k <= 0) continue;
    const col = s.color || '#ffe14d', w = s.width || 9;
    if (s.kind === 'text') {
      ctx.save();
      ctx.translate(s.x, s.y); ctx.rotate(s.rot || -0.08);
      font(400, s.size || 64, 'Marker', '1px'); ctx.textAlign = s.align || 'left'; ctx.textBaseline = 'alphabetic';
      const tw = ctx.measureText(s.text).width, x0 = s.align === 'center' ? -tw / 2 : 0;
      ctx.beginPath(); ctx.rect(x0 - 10, -(s.size || 64) * 1.2, (tw + 20) * k, (s.size || 64) * 1.6); ctx.clip();
      ctx.lineJoin = 'round'; ctx.lineWidth = (s.size || 64) * 0.18; ctx.strokeStyle = 'rgba(8,10,14,0.85)'; ctx.strokeText(s.text, 0, 0);
      ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.fillStyle = col; ctx.fillText(s.text, 0, 0);
      ctx.restore();
      continue;
    }
    const paths = penPoints(s);
    if (s.kind === 'x') {
      markerPath(paths[0], Math.min(1, k * 2), col, w);
      if (k > 0.5) markerPath(paths[1], (k - 0.5) * 2, col, w);
      continue;
    }
    const tip = markerPath(paths[0], k, col, w, s.dashed ? [2, w * 2.4] : null);
    if (s.kind === 'arrow' && k > 0.97) {
      const p = paths[0], a = p[p.length - 1], b = p[p.length - 6];
      const ang = Math.atan2(a[1] - b[1], a[0] - b[0]), L = w * 4.2;
      markerPath([[a[0] - Math.cos(ang - 0.55) * L, a[1] - Math.sin(ang - 0.55) * L], a, [a[0] - Math.cos(ang + 0.55) * L, a[1] - Math.sin(ang + 0.55) * L]], 1, col, w);
    }
  }
};
CARDS.pen.noSlide = true;

// Receipt that prints line by line (money stories). lines: [[label, value, accent?]], total: [label, value].
CARDS.receipt = function (c, ct, cx, cy) {
  const w = c.w || 640, lh = 64, lines = c.lines || [], step = c.step || 0.45;
  const fullH = 210 + lines.length * lh + (c.total ? 130 : 0) + 120;
  const shown = Math.min(lines.length + (c.total ? 1 : 0) + 1, (ct - 0.2) / step + 1);
  const h = Math.max(150, Math.min(fullH, 200 + Math.max(0, shown) * lh + (shown >= lines.length + 1 ? 140 : 0)));
  const top = cy - fullH / 2;
  ctx.save();
  ctx.translate(cx, top); ctx.rotate(c.tilt != null ? c.tilt : -0.025);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
  ctx.fillStyle = '#f6f3ec';
  ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.lineTo(w / 2, h);
  for (let x = w / 2; x > -w / 2; x -= 20) { ctx.lineTo(x - 10, h + 12); ctx.lineTo(x - 20, h); }
  ctx.closePath(); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.beginPath(); ctx.rect(-w / 2, 0, w, h); ctx.clip();
  const ink = '#1d1c1a';
  ctx.fillStyle = ink; ctx.textBaseline = 'alphabetic';
  font(800, 40, 'Mono', '2px'); ctx.textAlign = 'center'; ctx.fillText((c.title || 'RECEIPT').toUpperCase(), 0, 76);
  font(500, 20, 'Mono', '2px'); ctx.fillText((c.sub || '').toUpperCase(), 0, 112);
  const dash = y => { ctx.setLineDash([8, 7]); ctx.strokeStyle = 'rgba(29,28,26,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w / 2 + 30, y); ctx.lineTo(w / 2 - 30, y); ctx.stroke(); ctx.setLineDash([]); };
  dash(140);
  lines.forEach((ln, i) => {
    const y = 200 + i * lh;
    if (i + 1 > shown) return;
    font(600, 26, 'Mono', '1px'); ctx.textAlign = 'left'; ctx.fillStyle = ink; ctx.fillText(String(ln[0]).toUpperCase(), -w / 2 + 34, y);
    font(800, 30, 'Mono', '1px'); ctx.textAlign = 'right'; ctx.fillStyle = ln[2] ? '#c41e2e' : ink; ctx.fillText(String(ln[1]), w / 2 - 34, y);
  });
  if (c.total && shown >= lines.length + 1) {   // the total prints one step after the last line
    const y = 200 + lines.length * lh + 10;
    dash(y - 30);
    font(800, 30, 'Mono', '2px'); ctx.textAlign = 'left'; ctx.fillStyle = ink; ctx.fillText(String(c.total[0]).toUpperCase(), -w / 2 + 34, y + 30);
    font(900, 56, 'Inter', '0px'); ctx.textAlign = 'right'; ctx.fillStyle = '#c41e2e'; ctx.fillText(String(c.total[1]), w / 2 - 34, y + 40);
    for (let i = 0, x = -w / 2 + 60; x < w / 2 - 60; i++) { const bw = 2 + ((i * 7) % 5); ctx.fillStyle = ink; ctx.fillRect(x, y + 80, bw, 50); x += bw + 3 + ((i * 3) % 4); }
  }
  ctx.restore();
};
CARDS.receipt.noSlide = true;

// Rubber stamp that slams down over the frame ("GUILTY", "APPEALED").
CARDS.stamp = function (c, ct, cx, cy) {
  const k = pr(ct, 0, 0.18);
  if (k <= 0) return;
  const sc = lerp(2.6, 1, eOut(k)), shake = k >= 1 ? Math.max(0, 1 - (ct - 0.18) / 0.25) * 8 * Math.sin(ct * 90) : 0;
  const col = c.color || '#d6283b', size = c.size || 120;
  ctx.save();
  ctx.translate(cx + (c.dx || 0) + shake, cy + shake * 0.5); ctx.rotate(c.rot != null ? c.rot : -0.16); ctx.scale(sc, sc);
  ctx.globalAlpha *= Math.min(1, k * 1.6);
  font(900, size, 'Inter', '6px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(c.text).width + 70, th = size * 1.25;
  const plate = c.plate != null ? c.plate : 0.55;   // backing opacity: raise it (0.85) over a busy crowd
  ctx.fillStyle = `rgba(8,10,15,${plate})`; rrect(-tw / 2, -th / 2, tw, th, 18); ctx.fill();   // dark backing so the stamp reads on any background
  ctx.strokeStyle = col; ctx.lineWidth = 10; rrect(-tw / 2, -th / 2, tw, th, 18); ctx.stroke();
  ctx.lineWidth = 3; rrect(-tw / 2 + 14, -th / 2 + 14, tw - 28, th - 28, 10); ctx.stroke();
  ctx.fillStyle = col; ctx.fillText(c.text, 0, 6);
  if (c.sub) { font(800, size * 0.22, 'Mono', '4px'); const sw = ctx.measureText(c.sub.toUpperCase()).width + size * 0.3, sy = th / 2 + size * 0.28;
    ctx.fillStyle = `rgba(8,10,15,${Math.max(0.6, plate)})`; rrect(-sw / 2, sy - size * 0.18, sw, size * 0.36, size * 0.18); ctx.fill();
    ctx.fillStyle = col; ctx.fillText(c.sub.toUpperCase(), 0, sy); }
  ctx.restore();   // no ink-speckle texture (user: it punched black holes through the frame and looked mouldy)
};
CARDS.stamp.noSlide = true;

// Sinking shield: a team's shield floats on water and sinks one notch on every goal against it, with bubbles, while a counter ticks.
// {type: "sinking", badge, steps: [{t|at, count: false (no +1 on the counter), drop: true (sinks it the rest of the way, e.g. on "bottom")}], sink (share of the full sink per goal; default 1/steps), label: "Goals conceded", w, h, from: 0 (notches already sunk)}
CARDS.sinking = function (c, ct, cx, cy) {
  const w = c.w || 440, h = c.h || 560, k = eOut(pr(ct, 0, 0.4)), S0 = c.steps || [], n = S0.length + (c.from || 0);
  if (k <= 0) return;
  // each goal sinks it one notch (c.sink = the share of the full sink per notch; default 1/n, so the last notch takes it under); a step with drop: true sends it the rest of the way down
  const per = c.sink || 1 / Math.max(1, n); let lvl = (c.from || 0) * per, last = -9;
  S0.forEach(st => { const t = st.t != null ? st.t : 99; if (ct >= t) { lvl += (st.drop ? Math.max(0, 1 - lvl) : per) * ease(pr(ct, t, st.drop ? 0.9 : 0.45)); last = Math.max(last, t); } });
  const cnt = (c.from || 0) + S0.filter(st => st.count !== false && ct >= (st.t != null ? st.t : 99)).length, bh = c.badgeH || 260, water = -h / 2 + h * 0.42;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; ctx.fillStyle = '#0d1420'; rrect(-w / 2, -h / 2, w, h, 28); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.save(); rrect(-w / 2, -h / 2, w, h, 28); ctx.clip();
  const by = water - bh * 0.62 + lvl * (bh * 1.05) + Math.sin(ct * 2.2) * 6, tilt = Math.sin(ct * 1.7) * 0.05 + lvl * 0.22;
  ctx.save(); ctx.translate(0, by + bh / 2); ctx.rotate(tilt); drawBadge(0, 0, bh, c.badge); ctx.restore();
  const g = ctx.createLinearGradient(0, water, 0, h / 2); g.addColorStop(0, 'rgba(40,120,200,0.78)'); g.addColorStop(1, 'rgba(8,30,70,0.96)'); ctx.fillStyle = g;
  ctx.beginPath(); ctx.moveTo(-w / 2, h / 2); for (let x = -w / 2; x <= w / 2; x += 20) ctx.lineTo(x, water + Math.sin(x * 0.03 + ct * 3) * 8 + Math.sin(x * 0.07 - ct * 2) * 4); ctx.lineTo(w / 2, h / 2); ctx.closePath(); ctx.fill();
  const R = rng(c.seed || 3); for (let i = 0; i < 14; i++) { const bx = (R() - 0.5) * bh * 0.9, sp = 60 + R() * 90, ph = R() * 3, a = ct - last; if (a < 0 || a > 1.6) continue; const yy = by + bh * 0.8 - ((a * sp + ph * 40) % (bh * 1.2));
    if (yy > water + 6) { ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(bx, yy, 5 + R() * 7, 0, 7); ctx.stroke(); } }
  ctx.restore();
  const pop = 1 + 0.3 * Math.max(0, 1 - (ct - last) / 0.3); ctx.save(); ctx.translate(0, h / 2 - 118); ctx.scale(pop, pop); font(900, 150, 'Inter', '-3px'); ctx.fillStyle = '#ff4d5e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(cnt, 0, 0); ctx.restore();
  font(600, 24, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.textAlign = 'center'; ctx.fillText((c.label || 'Goals conceded').toUpperCase(), 0, h / 2 - 34);
  ctx.restore();
};
CARDS.sinking.noSlide = true;

// Goal ladder: columns race up a ladder towards a record line at the top; each stops short and a red chip shows the gap.
// {type: "ladder", max: 146, maxLabel: "Ronaldo · 146", items: [{name, value, color, at|t, note, done: true (retired, grey)}], h, w}
CARDS.ladder = function (c, ct, cx, cy) {
  const I = c.items, n = I.length, w = c.w || 940, h = c.h || 900, colW = Math.min(170, (w - 40) / n - 24), k = eOut(pr(ct, 0, 0.4)), max = c.max;
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; ctx.fillStyle = 'rgba(8,10,15,0.82)'; rrect(-w / 2, -h / 2, w, h, 28); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  const top = -h / 2 + 130, bot = h / 2 - 110, yOf = v => lerp(bot, top, v / max);
  for (let v = 0; v <= max; v += c.step || 25) { ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w / 2 + 30, yOf(v)); ctx.lineTo(w / 2 - 30, yOf(v)); ctx.stroke(); }
  const pulse = 0.6 + 0.4 * Math.sin(ct * 4);   // the record line glows
  ctx.strokeStyle = '#f1c453'; ctx.lineWidth = 7; ctx.shadowColor = '#f1c453'; ctx.shadowBlur = 24 * pulse; ctx.beginPath(); ctx.moveTo(-w / 2 + 30, top); ctx.lineTo(w / 2 - 30, top); ctx.stroke(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  font(900, 46, 'Inter'); ctx.fillStyle = '#f1c453'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.maxLabel || String(max), 0, top - 56);
  I.forEach((it, i) => {
    const x = (i - (n - 1) / 2) * (w - 60) / n, t = it.t != null ? it.t : 0.3, g = eOut(pr(ct, t, it.dur || 0.9)), v = it.value * g, y = yOf(v), col = it.done ? '#6b7280' : (it.color || '#fff');
    if (ct < t) { font(700, 28, 'Inter'); ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.fillText(it.name, x, bot + 44); return; }
    const gr = ctx.createLinearGradient(0, bot, 0, y); gr.addColorStop(0, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, col); ctx.fillStyle = gr; rrect(x - colW / 2, y, colW, bot - y, 12); ctx.fill();
    const tightV = y - top < 110; font(900, 60, 'Inter', '-1px'); ctx.fillStyle = '#fff'; ctx.fillText(Math.round(v), x, tightV ? y + 52 : y - 44);   // near the record line the number sits inside the bar
    font(700, 28, 'Inter'); ctx.fillStyle = it.done ? 'rgba(255,255,255,0.55)' : '#fff'; ctx.fillText(it.name, x, bot + 44);
    if (it.note && g >= 1) { const nk = eBack(pr(ct, t + (it.dur || 0.9) + 0.1, 0.3)); font(800, 26, 'Inter'); const tw = ctx.measureText(it.note).width + 30;
      const tight = y - top < 190; ctx.save(); ctx.translate(x, tight ? y + (y - top < 110 ? 116 : 44) : (y + top) / 2 - 30); ctx.scale(nk, nk); ctx.fillStyle = it.done ? '#4a5160' : '#d6283b'; rrect(-tw / 2, -24, tw, 48, 12); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(it.note, 0, 2); ctx.restore();
      if (nk > 0.5 && !tight) { ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y - 84); ctx.lineTo(x, top + 8); ctx.stroke(); ctx.setLineDash([]); } }
  });
  ctx.restore();
};
CARDS.ladder.noSlide = true;

// Match timeline: a 0-90 minute bar; goal pins drop onto it on their words and a glowing bracket marks a spell ("11 MIN").
// {type: "timeline", title, events: [{pos: 0..1, label, color, at|t, up: true, below: true (flat label under the bar)}], bracket: {from, to, label, at|t}, left: "0'", right: "90'", mid: "HT" (the centre label: "2:30" for a 5-minute zoom)}
CARDS.timeline = function (c, ct, cx, cy) {
  const w = c.w || 920, k = eOut(pr(ct, 0, 0.4));
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; ctx.fillStyle = 'rgba(8,10,15,0.85)'; rrect(-w / 2 - 40, -230, w + 80, 460, 28); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  if (c.title) { font(600, 26, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.title.toUpperCase(), 0, -185); }
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rrect(-w / 2, -8, w, 16, 8); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(-2, -22, 4, 44);
  font(600, 24, 'Mono'); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillText(c.left || "0'", -w / 2, 44); ctx.fillText(c.right || "90'", w / 2, 44); ctx.fillText(c.mid != null ? c.mid : 'HT', 0, 44);
  const B = c.bracket;
  if (B) { const bt = B.t != null ? B.t : 99, bk = eOut(pr(ct, bt, 0.5)); if (bk > 0) { const x0 = -w / 2 + B.from * w - 26, x1 = -w / 2 + lerp(B.from, B.to, bk) * w + 26, pl = 0.6 + 0.4 * Math.sin(ct * 5);
      ctx.fillStyle = 'rgba(214,40,59,' + (0.28 * pl + 0.1) + ')'; rrect(x0, -120, x1 - x0, 150, 14); ctx.fill(); ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 5; rrect(x0, -120, x1 - x0, 150, 14); ctx.stroke();
      if (bk >= 1) { const lk = eBack(pr(ct, bt + 0.5, 0.3)); font(900, 54, 'Inter'); const tw = ctx.measureText(B.label).width + 50; ctx.save(); ctx.translate((x0 + x1) / 2, 130); ctx.scale(lk, lk); ctx.fillStyle = '#d6283b'; rrect(-tw / 2, -44, tw, 88, 18); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(B.label, 0, 3); ctx.restore(); } } }
  const lvl = [], evs = c.events || [];   // pins close together get their labels at different heights (user: 11' and 13' piled up)
  evs.map((e, i) => [e.pos, i]).sort((p, q) => p[0] - q[0]).forEach(([pos, i], k, arr) => { lvl[i] = k > 0 && (pos - arr[k - 1][0]) * w < 120 ? (lvl[arr[k - 1][1]] + 1) % 3 : 0; });
  evs.forEach((e, ei) => { const t = e.t != null ? e.t : 0.4, a = pr(ct, t, 0.35); if (a <= 0) return;
    const x = -w / 2 + e.pos * w, y = lerp(-420, -52, eOut(a)) + (a >= 1 ? 0 : 0), col = e.color || '#fff', sq = a >= 1 ? 1 + 0.15 * Math.max(0, 1 - (ct - t - 0.35) / 0.2) : 1;
    ctx.save(); ctx.translate(x, y); ctx.scale(sq, sq); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-14, 24); ctx.lineTo(0, 52); ctx.lineTo(14, 24); ctx.fill();
    ctx.fillStyle = '#12151c'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fill(); ctx.restore();
    if (a >= 1 && e.label && e.below) { font(800, 30, 'Inter'); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(e.label, clamp(x, -w / 2 + 90, w / 2 - 90), 206); }   // below: a flat label under the bar (when a bracket fills the space above)
    else if (a >= 1 && e.label) { font(800, 26, 'Inter'); ctx.fillStyle = '#fff'; ctx.save(); ctx.translate(x + 8, y - 44 - (lvl[ei] || 0) * 46); ctx.rotate(-0.6); ctx.textAlign = 'left'; ctx.fillText(e.label, 0, 0); ctx.restore(); ctx.textAlign = 'center'; } });
  ctx.restore();
};
CARDS.timeline.noSlide = true;

// Draw pot: lottery balls tumble inside a glass bowl; on pickAt one ball rises out of the top, grows and shows its name (or "?").
// {type: "drawpot", balls: [{text: "BEL", color, color2}], pick: index, pickText: "?", pickAt|pickT, title, r}
CARDS.drawpot = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.45)), R0 = c.r || 290, B = c.balls, pt = c.pickT != null ? c.pickT : 99, br = c.ballR || 78;
  if (k <= 0) return;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  if (c.title) { font(600, 26, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.title.toUpperCase(), 0, -R0 - 60); }
  ctx.fillStyle = '#2a2f3a'; rrect(-R0 * 0.55, R0 * 0.92, R0 * 1.1, 46, 16); ctx.fill();   // base
  const g = ctx.createRadialGradient(-R0 * 0.3, -R0 * 0.4, R0 * 0.1, 0, 0, R0); g.addColorStop(0, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(160,200,255,0.08)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R0, 0, 7); ctx.fill();
  const ball = (x, y, r, b, rot, txt) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5; ctx.fillStyle = b.color || '#fff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.clip(); ctx.fillStyle = b.color2 || '#111'; ctx.fillRect(-r, r * 0.42, 2 * r, r); ctx.restore();
    font(900, r * (String(txt).length > 3 ? 0.42 : 0.58), 'Inter'); ctx.fillStyle = b.text2 || '#fff'; ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = r * 0.12; ctx.lineJoin = 'round'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.strokeText(txt, 0, -r * 0.08); ctx.fillText(txt, 0, -r * 0.08);
    ctx.restore(); };
  B.forEach((b, i) => {
    if (i === c.pick && ct >= pt) return;
    const sp = 2.2 + (i * 0.37) % 1.1, ph = i * 2.1, rr = (R0 - br - 8) * (0.45 + 0.5 * Math.abs(Math.sin(ct * 1.3 + i * 1.7)));
    ball(Math.cos(ct * sp + ph) * rr, Math.sin(ct * sp * 1.13 + ph * 1.4) * rr * 0.9 + R0 * 0.05, br, b, ct * (i % 2 ? 3 : -3), b.text);
  });
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, R0, 0, 7); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, R0 - 26, -2.5, -1.9); ctx.stroke();   // glass highlight
  if (c.pick != null && ct >= pt) { const a = eOut(pr(ct, pt, 0.5)), sc = lerp(1, c.pickScale || 1.9, a), y = lerp(-R0 * 0.3, -R0 - br * 1.5, a), wob = Math.sin((ct - pt) * 6) * 0.06;
    ball(0, y, br * sc, B[c.pick], wob, c.pickText != null ? c.pickText : B[c.pick].text);
    if (c.pickLabel) { const lk = eBack(pr(ct, pt + 0.4, 0.3)); font(800, 42, 'Inter'); const tw = ctx.measureText(c.pickLabel).width + 56; ctx.save(); ctx.translate(0, y + br * sc + 60); ctx.scale(lk, lk); ctx.fillStyle = 'rgba(8,10,15,0.9)'; rrect(-tw / 2, -38, tw, 76, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.pickLabel, 0, 3); ctx.restore(); } }
  ctx.restore();
};
CARDS.drawpot.noSlide = true;

// Unbeaten streak that shatters: a grid of green ticks counts up to n, then on breakAt a red X slams into the next slot,
// the frame shakes and every tick drops away. {type: "streak", n: 43, cols: 11, title, label: "games unbeaten", fill: seconds, breakAt|breakT}
//   marks: [3, 0, 2, ...] = a game-by-game strip instead: one chip per game on a dark plate, gold with the goals scored, grey dash for a blank (title above, no counter).
CARDS.streak = function (c, ct, cx, cy) {
  if (c.marks) {
    const M = c.marks, cell = c.cell || 86, w = M.length * cell, k = eOut(pr(ct, 0, 0.3)), f = c.fill != null ? c.fill : 1.2; if (k <= 0) return;
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy); ctx.fillStyle = 'rgba(6,10,20,0.84)'; rrect(-w / 2 - 22, -cell / 2 - (c.title ? 64 : 18), w + 44, cell + (c.title ? 82 : 36), 26); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (c.title) { font(600, 24, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.fillText(c.title.toUpperCase(), 0, -cell / 2 - 32); }
    M.forEach((m, i) => { const a = pr(ct, 0.1 + f * i / M.length, 0.22), x = -w / 2 + cell * (i + 0.5), r = cell * 0.41; ctx.save(); ctx.translate(x, 0); if (a <= 0) { ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.restore(); return; }
      const z = lerp(m ? 1.7 : 1.25, 1, eOut(a)); ctx.scale(z, z); ctx.fillStyle = m ? (c.color || '#ffd34d') : '#454c5c'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.fillStyle = m ? '#14171f' : '#c3c8d2'; font(900, cell * 0.5, 'Inter', '0px'); ctx.fillText(m ? String(m) : '–', 0, 2); ctx.restore(); });
    ctx.restore(); return;
  }
  const n = c.n, cols = c.cols || 11, cell = c.cell || 78, rows = Math.ceil((n + 1) / cols), w = cols * cell, fill = c.fill != null ? c.fill : 1.2, bt = c.breakT != null ? c.breakT : 99, k = eOut(pr(ct, 0, 0.35));
  if (k <= 0) return;
  const R = rng(c.seed || 5), broke = ct >= bt, shown = Math.min(n, Math.floor(n * clamp((ct - 0.1) / Math.max(0.01, fill), 0, 1)));
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy);
  if (c.title) { font(600, 26, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.title.toUpperCase(), 0, -rows * cell / 2 - 44); }
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + cell / 2 + (i % cols) * cell, y = -rows * cell / 2 + cell / 2 + Math.floor(i / cols) * cell, r = cell * 0.4, vx = (R() - 0.5) * 500, d0 = R() * 0.25, sp = (R() - 0.5) * 8;
    if (i === n) { if (broke) { const a = pr(ct, bt, 0.2), sc = lerp(3, 1, eOut(a)); ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.fillStyle = '#d6283b'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * 0.42, -r * 0.42); ctx.lineTo(r * 0.42, r * 0.42); ctx.moveTo(r * 0.42, -r * 0.42); ctx.lineTo(-r * 0.42, r * 0.42); ctx.stroke(); ctx.restore(); }
      else { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      continue; }
    if (i >= shown) { ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); continue; }
    const ft = broke ? Math.max(0, ct - bt - 0.12 - d0) : 0, fy = ft * ft * 2400, fx = vx * ft, pop = i === shown - 1 && !broke ? 1.25 : 1;
    if (fy > 1700) continue;
    ctx.save(); ctx.translate(x + fx, y + fy); ctx.rotate(sp * ft); ctx.scale(pop, pop); ctx.fillStyle = broke ? '#5d6470' : '#2ecc71'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-r * 0.45, 0); ctx.lineTo(-r * 0.1, r * 0.35); ctx.lineTo(r * 0.48, -r * 0.35); ctx.stroke(); ctx.restore();
  }
  const by = rows * cell / 2 + 110; font(900, 170, 'Inter', '-4px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = broke ? '#ff4d5e' : '#fff';
  const jl = broke ? 1 + 0.2 * Math.max(0, 1 - (ct - bt) / 0.3) : 1; ctx.save(); ctx.translate(0, by); ctx.scale(jl, jl); ctx.fillText(broke ? (c.broken || 'OVER') : shown, 0, 0); ctx.restore();
  font(600, 26, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.fillText((broke ? (c.brokenLabel || 'after ' + n + ' games') : (c.label || 'games unbeaten')).toUpperCase(), 0, by + 120);
  ctx.restore();
};
CARDS.streak.noSlide = true;

// TV score bug: two team chips with the score between them and the match minute; a goal pops the changed number, a red card adds a red square.
// {type: "scorebug", home: {name: "ESP", color}, away: {name: "ENG", color}, score: [0, 1], from: [0, 0], goalAt|goalT, min: "45'", red: "away"}
CARDS.scorebug = function (c, ct, cx, cy) {
  if (c.seq) { const i = c.seq.filter(q => ct >= q.t).length, q = c.seq[i - 1]; c = { ...c, seq: null, from: i > 1 ? c.seq[i - 2].score : c.from || [0, 0], score: q ? q.score : c.from || [0, 0], goalT: q ? q.t : 1e9, min: q ? q.min : c.min }; }   // several goals: seq [{at, score, min}]
  const k = eOut(pr(ct, 0, 0.3)), gt = c.goalT != null ? c.goalT : 0.5, sc = c.from && ct < gt ? c.from : c.score, w = 620, h = 104;
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy - (1 - k) * 30);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; ctx.fillStyle = 'rgba(8,10,15,0.92)'; rrect(-w / 2, -h / 2, w, h, 20); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  [[c.home, -1, 0], [c.away, 1, 1]].forEach(([tm, sd, i]) => {
    ctx.fillStyle = tm.color; rrect(sd < 0 ? -w / 2 + 10 : w / 2 - 28, -h / 2 + 12, 18, h - 24, 8); ctx.fill();
    font(800, 50, 'Inter', '1px'); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tm.name, sd * 190, 3);
    if (c.red === (i ? 'away' : 'home')) { ctx.fillStyle = '#e0202f'; rrect(sd * 190 - 14, -h / 2 - 40, 28, 38, 5); ctx.fill(); }
    const ch = c.from && c.from[i] !== c.score[i] && ct >= gt, pp = ch ? 1 + 0.6 * Math.max(0, 1 - (ct - gt) / 0.35) : 1;
    ctx.save(); ctx.translate(sd * 52, 3); ctx.scale(pp, pp); font(900, 68, 'Inter'); ctx.fillStyle = ch && ct - gt < 1.2 ? '#f1c453' : '#fff'; ctx.fillText(sc[i], 0, 0); ctx.restore();
  });
  font(900, 50, 'Inter'); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillText('–', 0, 0);
  if (c.min) { font(700, 30, 'Mono'); const mw = ctx.measureText(c.min).width + 36; ctx.fillStyle = '#d6283b'; rrect(-mw / 2, h / 2 - 6, mw, 46, 12); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(c.min, 0, h / 2 + 18); }
  ctx.restore();
};
CARDS.scorebug.noSlide = true;

// Stopwatch (backlog item): a chrome stopwatch whose hand races round and locks on a value with a jolt, while the readout counts.
// {type: "stopwatch", value: 20, max: 60, unit: "MIN", prefix: "<", dur: 1.6, lockT|lockAt, label, color, r}
CARDS.stopwatch = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.4)), R0 = c.r || 230, col = c.color || '#ff4d5e', max = c.max || 60, dur = c.dur || 1.6, lt = c.lockT != null ? c.lockT : 0.3 + dur;
  if (k <= 0) return;
  const run = clamp((ct - 0.3) / Math.max(0.1, lt - 0.3), 0, 1), locked = ct >= lt, v = c.value * eOut(run), jolt = locked ? Math.max(0, 1 - (ct - lt) / 0.35) : 0;
  ctx.save(); ctx.translate(cx + (c.dx || 0) + (locked ? 0 : Math.sin(ct * 50) * 2), cy); ctx.scale(k * (1 + jolt * 0.1), k * (1 + jolt * 0.1));
  ctx.fillStyle = '#c9ced6'; rrect(-26, -R0 - 62, 52, 50, 10); ctx.fill(); ctx.fillStyle = '#8d939d'; rrect(-40, -R0 - 84, 80, 30, 10); ctx.fill();   // crown
  ctx.save(); ctx.rotate(0.7); ctx.fillStyle = '#c9ced6'; rrect(-16, -R0 - 40, 32, 36, 8); ctx.fill(); ctx.restore();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  const g = ctx.createLinearGradient(-R0, -R0, R0, R0); g.addColorStop(0, '#f2f4f7'); g.addColorStop(1, '#8d939d'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R0 + 22, 0, 7); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#12151c'; ctx.beginPath(); ctx.arc(0, 0, R0, 0, 7); ctx.fill();
  const a1 = -Math.PI / 2 + v / max * Math.PI * 2;
  ctx.fillStyle = col; ctx.globalAlpha *= 0.3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R0 - 8, -Math.PI / 2, a1); ctx.closePath(); ctx.fill(); ctx.globalAlpha /= 0.3;   // swept wedge
  for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, big = i % 5 === 0; ctx.strokeStyle = big ? '#fff' : 'rgba(255,255,255,0.4)'; ctx.lineWidth = big ? 6 : 3;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * (R0 - (big ? 34 : 20)), Math.sin(a) * (R0 - (big ? 34 : 20))); ctx.lineTo(Math.cos(a) * (R0 - 10), Math.sin(a) * (R0 - 10)); ctx.stroke(); }
  ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-Math.cos(a1) * 30, -Math.sin(a1) * 30); ctx.lineTo(Math.cos(a1) * (R0 - 44), Math.sin(a1) * (R0 - 44)); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill();
  font(900, R0 * 0.3, 'Inter', '-2px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = locked ? col : '#fff';
  ctx.fillText((locked && c.prefix ? c.prefix : '') + Math.round(v) + (c.unit ? ' ' + c.unit : ''), 0, R0 * 0.48);
  if (c.label) { font(800, 40, 'Inter'); const tw = ctx.measureText(c.label).width + 56; ctx.fillStyle = 'rgba(8,10,15,0.88)'; rrect(-tw / 2, R0 + 50, tw, 74, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(c.label, 0, R0 + 89); }
  ctx.restore();
};
CARDS.stopwatch.noSlide = true;

// Countdown rank banner: a giant "#5" slams in, then the name and club slide out beside it (for top-five countdowns).
// {type: "rank", n: 5, name, sub, color, gold: true (number one)}
CARDS.rank = function (c, ct, cx, cy) {
  const a = pr(ct, 0, 0.28), sc = lerp(3.2, 1, eOut(a)), col = c.gold ? '#f1c453' : (c.color || '#ffffff'), tk = eOut(pr(ct, 0.22, 0.35));
  if (a <= 0) return;
  ctx.save(); ctx.translate(cx, cy);
  font(800, 62, 'Inter'); const nw = ctx.measureText(c.name || '').width; font(600, 30, 'Mono', '3px'); const sw = ctx.measureText((c.sub || '').toUpperCase()).width;
  const numW = 250, tw = Math.max(nw, sw) + 60, tot = numW + tw * tk, x0 = -tot / 2;
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12; ctx.fillStyle = 'rgba(8,10,15,0.9)'; rrect(x0, -80, tot, 160, 26); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.fillStyle = c.gold ? '#f1c453' : (c.color2 || '#d6283b'); rrect(x0, -80, numW, 160, 26); ctx.fill();
  ctx.save(); ctx.translate(x0 + numW / 2, 4); ctx.scale(sc, sc); ctx.globalAlpha *= Math.min(1, a * 2); font(900, 130, 'Inter', '-4px'); ctx.fillStyle = c.gold ? '#1a1405' : '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('#' + c.n, 0, 0); ctx.restore();
  if (tk > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x0 + numW, -80, tw * tk, 160); ctx.clip(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    font(800, 62, 'Inter'); ctx.fillStyle = col; ctx.fillText(c.name || '', x0 + numW + 30, -18); font(600, 30, 'Mono', '3px'); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText((c.sub || '').toUpperCase(), x0 + numW + 30, 40); ctx.restore(); }
  ctx.restore();
};
CARDS.rank.noSlide = true;

// Fate tiles: a row of club tiles (stylised shield + season) that flip to RELEGATED (red) or STAYED UP (green) on their word.
// {type: "fates", title, items: [{name, sub, badge: {colors, text, style}, fate: "down"|"up", t|at}]} (no t = already revealed; t: 99 = still "?")
CARDS.fates = function (c, ct, cx, cy) {
  const I = c.items, n = I.length, gap = 14, tw = Math.min(200, (W - 60 - gap * (n - 1)) / n), th = tw * 1.5, tot = n * tw + (n - 1) * gap, k = eOut(pr(ct, 0, 0.4));
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy + (1 - k) * 40);
  if (c.title) { font(600, 24, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.title.toUpperCase(), 0, -th / 2 - 40); }
  I.forEach((it, i) => {
    const x = -tot / 2 + tw / 2 + i * (tw + gap), t = it.t, fk = t == null ? 1 : ease(pr(ct, t, 0.5)), done = fk >= 0.5, sx = Math.abs(Math.cos(fk * Math.PI)) || 0.02;
    const FT = { up: ['#1f8a4c', 'STAYED UP'], down: ['#b3202f', 'RELEGATED'], win: ['#b8892a', 'CHAMPIONS'], second: ['#4a5160', '2ND'] }, fd = FT[it.fate] || FT.down, col = !done ? '#2a2f3a' : fd[0], pop = t != null && fk >= 1 ? 1 + 0.08 * Math.sin(Math.min(1, (ct - t - 0.5) / 0.3) * Math.PI) : 1;
    ctx.save(); ctx.translate(x, 0); ctx.scale(sx * pop, pop);
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10; ctx.fillStyle = col; rrect(-tw / 2, -th / 2, tw, th, 18); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
    font(700, tw * 0.12, 'Inter'); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.sub || '', 0, -th / 2 + tw * 0.16);
    if (it.badge) drawBadge(0, -th * 0.06, tw * 0.62, it.badge);
    font(800, tw * 0.125, 'Inter'); ctx.fillStyle = '#fff'; ctx.fillText(done ? (it.label || fd[1]) : '?', 0, th / 2 - tw * 0.3);
    font(700, tw * 0.13, 'Inter'); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillText(it.name, 0, th / 2 - tw * 0.13);
    ctx.restore();
  });
  if (c.count) {   // big running count of the relegated ones underneath
    let nd = 0, last = -9; I.forEach(it => { const t = it.t == null ? -9 : it.t + 0.5; if (it.fate !== 'up' && it.fate !== 'win' && ct >= t) { nd++; last = Math.max(last, t); } });
    const pk = 1 + 0.25 * Math.max(0, 1 - (ct - last) / 0.3);
    ctx.save(); ctx.translate(0, th / 2 + 190); ctx.scale(pk, pk); font(900, 230, 'Inter', '-4px'); ctx.fillStyle = '#ff4d5e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(nd, 0, 0); ctx.restore();
    font(600, 26, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.fillText(String(c.count === true ? 'relegated' : c.count).toUpperCase(), 0, th / 2 + 340);
  }
  ctx.restore();
};
CARDS.fates.noSlide = true;

// Trapdoor: club shields stand on a stage floor; on its word the doors under one swing open and it drops out of sight.
// {type: "trapdoor", items: [{name, badge, t|at, stay: true (the doors rattle but hold, a green glow), rattle (s the doors and shield keep shaking, default 0.5), glow: false (no green glow: an open question), tag, tagColor}]}
CARDS.trapdoor = function (c, ct, cx, cy) {
  const I = c.items, n = I.length, sp = Math.min(330, 900 / n), k = eOut(pr(ct, 0, 0.4)), fw = sp * n + 80;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy); ctx.scale(c.scale || 1, c.scale || 1);
  ctx.fillStyle = '#3b2a1c'; rrect(-fw / 2, 0, fw, 46, 10); ctx.fill(); ctx.fillStyle = '#5a4230'; rrect(-fw / 2, 0, fw, 14, 7); ctx.fill();
  I.forEach((it, i) => {
    const x = (i - (n - 1) / 2) * sp, t = it.t != null ? it.t : 0.8, a = ct - t, dw = 110, open = it.stay ? 0 : ease(pr(ct, t, 0.25));
    ctx.fillStyle = '#05060a'; ctx.fillRect(x - dw, 0, 2 * dw, 46);
    for (const sd of [-1, 1]) { ctx.save(); ctx.translate(x + sd * dw, 4); ctx.rotate(sd * (-open * 1.35 + (it.stay && a > 0 && a < (it.rattle || 0.5) ? Math.sin(a * 40) * 0.05 : 0))); ctx.fillStyle = '#6b4f38'; ctx.fillRect(sd > 0 ? -dw + 2 : 0, -4, dw - 2, 16); ctx.restore(); }
    const fall = it.stay || a < 0.12 ? 0 : (a - 0.12) * (a - 0.12) * 2600, wob = (a > -0.5 && a < 0) || (it.stay && a > 0 && a < (it.rattle || 0)) ? Math.sin(ct * 40) * 4 : 0, bob = Math.sin(ct * 2.4 + i) * 4;
    if (fall < 900) { ctx.save(); ctx.beginPath(); ctx.rect(-600, -700, 1200, 700 + (fall > 0 ? 46 : 0)); if (fall > 0) ctx.clip();
      if (it.stay && a > 0 && it.glow !== false) { const g = ctx.createRadialGradient(x, -150, 0, x, -150, 220); g.addColorStop(0, 'rgba(46,204,113,0.5)'); g.addColorStop(1, 'rgba(46,204,113,0)'); ctx.fillStyle = g; ctx.fillRect(x - 220, -370, 440, 440); }
      ctx.translate(x + wob, -150 + bob + fall); ctx.rotate(fall > 0 ? Math.min(0.5, fall / 900) * (i % 2 ? 1 : -1) : 0); drawBadge(0, 0, 230, it.badge);
      ctx.restore(); }
    font(800, 34, 'Inter'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const tw = ctx.measureText(it.name).width + 40;
    ctx.fillStyle = 'rgba(8,10,15,0.85)'; rrect(x - tw / 2, 70, tw, 56, 28); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(it.name, x, 99);
    if (a > 0.35) { const rk = eBack(pr(ct, t + 0.35, 0.3)), lab = it.tag || (it.stay ? 'STAYED UP' : 'RELEGATED'); font(900, 36, 'Inter', '2px'); const lw = ctx.measureText(lab).width + 44;
      ctx.save(); ctx.translate(x, 170); ctx.scale(rk, rk); ctx.fillStyle = it.tagColor || (it.stay ? '#1f8a4c' : '#d6283b'); rrect(-lw / 2, -30, lw, 60, 14); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(lab, 0, 3); ctx.restore(); }
  });
  ctx.restore();
};
CARDS.trapdoor.noSlide = true;

// League lift (built for Part 6, "who is in the new league"): division bands stacked top to bottom (highest division first); club shields fall (red arrow) or rise (green arrow)
// into the focus band, each on its word. Dashed slots in the focus band wait for them.
// {type: "divisions", tiers: ["PREMIER LEAGUE", "CHAMPIONSHIP", "LEAGUE ONE"], focus: 1, note: "+ 18 clubs stay", w, bandH, shield, cols, accent,
//  moves: [{name, badge: {colors, text, style}, from, to (band indexes), col (column, default = its index), t|at, dur}]}   (no t = 0.7 s + 0.55 s per move)
CARDS.divisions = function (c, ct, cx, cy) {
  const T = c.tiers || ['PREMIER LEAGUE', 'CHAMPIONSHIP', 'LEAGUE ONE'], nT = T.length, M = c.moves || [], w = c.w || 940, bh = c.bandH || 270, gap = 16, foc = c.focus != null ? c.focus : 1;
  const cols = c.cols || M.length, cw = (w - 40) / cols, sh = c.shield || 104, acc = c.accent || '#3FE0C5', k = eOut(pr(ct, 0, 0.4));
  const bandY = i => (i - (nT - 1) / 2) * (bh + gap), colX = j => (j - (cols - 1) / 2) * cw, restY = i => bandY(i) + 8, colOf = (m, i) => m.col != null ? m.col : i;
  const ghost = (x, y, a, fill) => {
    const gw = sh * 0.82; ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= a; ctx.setLineDash([9, 9]); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.moveTo(-gw / 2, -sh / 2); ctx.lineTo(gw / 2, -sh / 2); ctx.lineTo(gw / 2, sh * 0.05); ctx.quadraticCurveTo(gw / 2, sh * 0.35, 0, sh / 2); ctx.quadraticCurveTo(-gw / 2, sh * 0.35, -gw / 2, sh * 0.05); ctx.closePath();
    if (fill) { ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fill(); } ctx.stroke(); ctx.restore();
  };
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy + (1 - k) * 40);
  for (let i = 0; i < nT; i++) {
    const y = bandY(i), f = i === foc;
    ctx.save(); if (f) { ctx.shadowColor = acc; ctx.shadowBlur = 34; }
    ctx.fillStyle = f ? 'rgba(10,26,30,0.9)' : 'rgba(8,10,15,0.74)'; rrect(-w / 2, y - bh / 2, w, bh, 22); ctx.fill(); ctx.restore();
    ctx.lineWidth = f ? 4 : 2; ctx.strokeStyle = f ? acc : 'rgba(255,255,255,0.16)'; rrect(-w / 2, y - bh / 2, w, bh, 22); ctx.stroke();
    font(700, 24, 'Mono', '5px'); ctx.fillStyle = f ? acc : 'rgba(230,232,236,0.55)'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(T[i], -w / 2 + 30, y - bh / 2 + 34);
    if (f && c.note) { ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(230,232,236,0.7)'; ctx.fillText(String(c.note).toUpperCase(), w / 2 - 30, y - bh / 2 + 34); }
    for (let j = 0; j < cols; j++) {   // waiting slots / the clubs that are not moving
      const mv = M.findIndex((m, q) => colOf(m, q) === j && (m.to === i || m.from === i)); if (mv >= 0 && M[mv].from === i) continue;
      if (mv >= 0) { const m = M[mv], t = m.t != null ? m.t : 0.7 + mv * 0.55; ghost(colX(j), restY(i), 1 - pr(ct, t + (m.dur || 0.55), 0.2), false); } else ghost(colX(j), restY(i), f ? 0.22 : 0.3, !f);
    }
  }
  M.forEach((m, i) => {
    const x = colX(colOf(m, i)), t = m.t != null ? m.t : 0.7 + i * 0.55, d = m.dur || 0.55, u = pr(ct, t, d), down = m.to > m.from, y0 = restY(m.from), y1 = restY(m.to), ap = eBack(pr(ct, 0.15 + i * 0.07, 0.35));
    const mov = p => down ? p * p : eOut(p), land = ct - (t + d), fy = lerp(y0, y1, mov(u)) + (u < 1 ? Math.sin(ct * 2.6 + i * 1.3) * 3 * (1 - u) : -Math.exp(-Math.max(0, land) * 8) * Math.sin(Math.max(0, land) * 26) * 9);
    if (ap <= 0) return;
    ctx.save(); ctx.translate(x, 0);
    if (u > 0 && u < 1) for (let q = 3; q >= 1; q--) { ctx.save(); ctx.globalAlpha *= 0.3 / q; drawBadge(0, lerp(y0, y1, mov(clamp(u - 0.09 * q, 0, 1))), sh * ap, { ...m.badge, text: '' }); ctx.restore(); }   // the trail has no initials (they would pile up over the name)
    if (land > 0 && land < 0.5) { ctx.save(); ctx.globalAlpha *= 1 - land / 0.5; ctx.strokeStyle = down ? '#ff4d5e' : '#2ecc71'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, y1 + sh * 0.5, 40 + land * 240, 10 + land * 50, 0, 0, 7); ctx.stroke(); ctx.restore(); }
    drawBadge(0, fy, sh * ap, m.badge);
    const lines = String(m.label || m.name).split(' ').length > 1 ? String(m.label || m.name).split(' ') : [String(m.label || m.name)], fs = lines.length > 1 ? 25 : 24, ph = lines.length > 1 ? 64 : 40, py = fy + sh / 2 + 30 + (lines.length > 1 ? 4 : 0) * ap;
    font(800, fs, 'Inter'); const tw = Math.min(cw - 6, Math.max(...lines.map(s => ctx.measureText(s).width)) + 26);
    ctx.save(); ctx.globalAlpha *= clamp(ap, 0, 1); ctx.fillStyle = 'rgba(8,10,15,0.88)'; rrect(-tw / 2, py - ph / 2 + 8, tw, ph, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((s, q) => ctx.fillText(s, 0, py + 8 + (q - (lines.length - 1) / 2) * 27)); ctx.restore();
    if (land > 0) { const ck = eBack(pr(ct, t + d - 0.05, 0.3)), ax = sh * 0.42 + 6, ay = fy - sh * 0.42; ctx.save(); ctx.translate(ax, ay); ctx.scale(ck, ck);
      ctx.fillStyle = down ? '#d6283b' : '#1f8a4c'; ctx.beginPath(); ctx.arc(0, 0, 23, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); if (down) { ctx.moveTo(-10, -6); ctx.lineTo(10, -6); ctx.lineTo(0, 10); } else { ctx.moveTo(-10, 6); ctx.lineTo(10, 6); ctx.lineTo(0, -10); } ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.restore();
  });
  ctx.restore();
};
CARDS.divisions.noSlide = true;

// Coin flip: a gold coin spins in the air and lands showing a number, for "it's close to 50/50" odds.
// {type: "coin", text: "42%", label, landT|landAt, sub}
CARDS.coin = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.4)), lt = c.landT != null ? c.landT : 1.6, fk = pr(ct, 0.2, lt - 0.2), landed = ct >= lt, R0 = c.r || 210;
  if (k <= 0) return;
  const h = landed ? 0 : Math.sin(fk * Math.PI) * 420, spin = landed ? 0 : fk * Math.PI * 9, sy = landed ? 1 : Math.cos(spin), bounce = landed ? Math.max(0, 1 - (ct - lt) / 0.4) * Math.abs(Math.sin((ct - lt) * 22)) * 30 : 0;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, R0 + 40, R0 * (0.9 - h / 1200), 26, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(0, -h - bounce); ctx.scale(1, Math.abs(sy) < 0.05 ? 0.05 : sy);
  const g = ctx.createLinearGradient(-R0, -R0, R0, R0); g.addColorStop(0, '#ffe58a'); g.addColorStop(0.5, '#f1c453'); g.addColorStop(1, '#a8801f');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R0, 0, 7); ctx.fill(); ctx.strokeStyle = '#8a6a1a'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, R0 - 18, 0, 7); ctx.stroke();
  font(900, R0 * 0.62, 'Inter', '-3px'); ctx.fillStyle = '#5a4210'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(landed || sy > 0 ? (c.text || '?') : '?', 0, -6);
  if (c.sub) { font(800, R0 * 0.13, 'Inter', '3px'); ctx.fillText(c.sub.toUpperCase(), 0, R0 * 0.48); }
  ctx.restore();
  if (c.label && landed) { const lk = eBack(pr(ct, lt + 0.15, 0.3)); font(800, 44, 'Inter'); const tw = ctx.measureText(c.label).width + 56;
    ctx.save(); ctx.translate(0, R0 + 130); ctx.scale(lk, lk); ctx.fillStyle = 'rgba(8,10,15,0.85)'; rrect(-tw / 2, -40, tw, 80, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.label, 0, 3); ctx.restore(); }
  ctx.restore();
};
CARDS.coin.noSlide = true;

// Dog (built for the Major story): a big St Bernard, side on. mode "trot" runs from x `from` to `to` (px) over `dur` with legs going;
// mode "sit" sits and wags. `box: true` hangs a collection box on his collar and `coins: true` drops coins into it. {scale, label, dir}
function drawDog(x, y, s, t, o) {
  const moving = o.moving, ph = t * 11, bob = moving ? Math.abs(Math.sin(ph)) * 8 : Math.sin(t * 2.2) * 2, d = o.dir || 1;
  ctx.save(); ctx.translate(x, y - bob * s); ctx.scale(s * d, s);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(10, 118 + bob, 170, 20, 0, 0, 7); ctx.fill();
  if (o.sit) { ctx.translate(110, 118); ctx.rotate(-0.2); ctx.translate(-110, -118); }   // sitting: haunches down, chest up
  const W = '#f4efe6', Br = '#8a4b22', Dk = '#3a2414';
  const wag = Math.sin(t * (moving ? 14 : 9)) * 0.35;   // tail
  ctx.save(); ctx.translate(-150, -30); ctx.rotate(-0.9 + wag); ctx.fillStyle = Br; rrect(-14, -90, 28, 100, 14); ctx.fill(); ctx.fillStyle = W; ctx.beginPath(); ctx.arc(0, -86, 15, 0, 7); ctx.fill(); ctx.restore();
  const leg = (lx, off, back) => { const a = moving ? Math.sin(ph + off) * 0.55 : (o.sit && back ? 1.1 : 0); ctx.save(); ctx.translate(lx, 30); ctx.rotate(a);
    ctx.fillStyle = back ? Br : W; rrect(-20, 0, 40, o.sit && back ? 60 : 90, 18); ctx.fill(); ctx.fillStyle = W; rrect(-24, (o.sit && back ? 60 : 90) - 16, 52, 22, 11); ctx.fill(); ctx.restore(); };
  leg(-110, Math.PI, true); leg(80, 0, false);
  ctx.save();
  ctx.fillStyle = W; ctx.beginPath(); ctx.ellipse(-10, 0, 165, 78, 0, 0, 7); ctx.fill();
  ctx.fillStyle = Br; ctx.beginPath(); ctx.ellipse(-50, -22, 105, 58, 0, Math.PI, 2 * Math.PI); ctx.fill(); ctx.beginPath(); ctx.ellipse(-70, -10, 80, 50, 0.2, 0, 7); ctx.fill();
  ctx.restore();
  leg(-80, 0, true); leg(110, Math.PI, false);
  const hy = o.sit ? -95 : -70, hx = 150;
  ctx.fillStyle = W; ctx.beginPath(); ctx.ellipse(118, -20 + (o.sit ? -20 : 0), 62, 70, 0.5, 0, 7); ctx.fill();   // neck/chest
  if (o.box) { ctx.fillStyle = '#c8102e'; rrect(96, hy + 62, 78, 16, 8); ctx.fill();   // collar
    ctx.fillStyle = '#7a4a1e'; rrect(104, hy + 76, 62, 56, 8); ctx.fill(); ctx.fillStyle = '#f1c453'; rrect(118, hy + 84, 34, 7, 3); ctx.fill();
    font(900, 26, 'Inter'); ctx.fillStyle = '#f1c453'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.save(); ctx.translate(135, hy + 112); ctx.scale(d, 1); ctx.fillText('£', 0, 0); ctx.restore(); }
  ctx.fillStyle = W; ctx.beginPath(); ctx.arc(hx, hy, 62, 0, 7); ctx.fill();   // head
  ctx.fillStyle = Br; ctx.beginPath(); ctx.ellipse(hx - 28, hy - 22, 40, 44, 0.3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(hx + 34, hy - 30, 26, 30, -0.3, 0, 7); ctx.fill();
  ctx.fillStyle = W; rrect(hx - 4, hy - 62, 16, 60, 8); ctx.fill();   // blaze
  ctx.fillStyle = Dk; ctx.save(); ctx.translate(hx - 52, hy - 10); ctx.rotate(0.25 + (moving ? Math.sin(ph) * 0.2 : 0)); rrect(-22, 0, 40, 76, 20); ctx.fill(); ctx.restore();   // ear
  ctx.fillStyle = W; ctx.beginPath(); ctx.ellipse(hx + 46, hy + 22, 44, 32, 0, 0, 7); ctx.fill();   // muzzle
  ctx.fillStyle = '#16181d'; ctx.beginPath(); ctx.ellipse(hx + 84, hy + 8, 14, 11, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(hx + 14, hy - 14, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#e86a7a'; rrect(hx + 44, hy + 40, 22, 26 + Math.sin(t * 12) * 5, 11); ctx.fill();   // tongue
  ctx.restore();
}
CARDS.dog = function (c, ct, cx, cy) {
  const s = c.scale || 1, dur = c.dur || 3, trot = c.mode !== 'sit', k = trot ? pr(ct, 0, dur) : 1;
  const x = trot ? lerp(c.from != null ? c.from : -300, c.to != null ? c.to : W + 300, k) : cx, a = trot ? 1 : eBack(pr(ct, 0, 0.4));
  if (a <= 0) return;
  const moving = trot && k < 1, d = c.dir || (trot && (c.to != null ? c.to : W + 300) < (c.from != null ? c.from : -300) ? -1 : 1);
  ctx.save(); ctx.globalAlpha *= Math.min(1, a);
  drawDog(x, cy, s * (trot ? 1 : a), ct, { moving, sit: !trot || (c.sitAfter && !moving), box: c.box, dir: d });
  if (c.coins) { const R = rng(4); for (let i = 0; i < (c.coinN || 8); i++) { const t0 = 0.4 + i * (c.coinStep || 0.45), u = (ct - t0) / 0.5; R(); if (u < 0 || u > 1) continue;
    const bx = x + 135 * s * d, by = cy - 30 * s, sx = bx + (R() - 0.5) * 300, yy = lerp(by - 380 * s, by, u * u), xx = lerp(sx, bx, u);
    ctx.fillStyle = '#f1c453'; ctx.strokeStyle = '#a8801f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(xx, yy, 20 * s, 20 * s * Math.abs(Math.cos(u * 9)) + 3, 0, 0, 7); ctx.fill(); ctx.stroke(); } }
  if (c.label && (!trot || !moving)) { font(700, 34, 'Inter'); const tw = ctx.measureText(c.label).width + 40, ly = cy - 250 * s;
    ctx.fillStyle = 'rgba(255,255,255,0.94)'; rrect(x - tw / 2, ly - 28, tw, 56, 28); ctx.fill(); ctx.fillStyle = '#16181d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.label, x, ly + 2); }
  ctx.restore();
};
CARDS.dog.noSlide = true;

// Debt ledger: an old paper page; rows write themselves in ink and the total counts up in red and gets underlined.
// {type: "ledger", title, rows: [[label, value]], total: {label, value, prefix}, step}
CARDS.ledger = function (c, ct, cx, cy) {
  const w = c.w || 820, rows = c.rows || [], rh = 84, h = 230 + rows.length * rh + 190, k = eBack(pr(ct, 0, 0.45)), step = c.step || 0.45;
  if (k <= 0) return;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k * (1 + 0.012 * ct), k * (1 + 0.012 * ct)); ctx.rotate(-0.02);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16; ctx.fillStyle = '#efe4c8'; rrect(-w / 2, -h / 2, w, h, 10); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(90,60,20,0.25)'; ctx.lineWidth = 2; for (let i = 0; i <= rows.length + 1; i++) { const y = -h / 2 + 210 + i * rh; ctx.beginPath(); ctx.moveTo(-w / 2 + 40, y); ctx.lineTo(w / 2 - 40, y); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(180,40,40,0.4)'; ctx.beginPath(); ctx.moveTo(w / 2 - 250, -h / 2 + 130); ctx.lineTo(w / 2 - 250, h / 2 - 40); ctx.stroke();
  ctx.fillStyle = '#2a2116'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(700, 46, 'Georgia, serif'); ctx.fillText(c.title || 'ACCOUNTS', 0, -h / 2 + 76);
  if (c.sub) { font(500, 24, 'Mono', '4px'); ctx.fillText(c.sub.toUpperCase(), 0, -h / 2 + 126); }
  rows.forEach((r, i) => { const rk = pr(ct, 0.5 + i * step, 0.4); if (rk <= 0) return; const y = -h / 2 + 210 + i * rh + rh / 2;
    ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, y - rh / 2, w * rk, rh); ctx.clip(); font(400, 40, 'Marker'); ctx.fillStyle = '#23324f'; ctx.textAlign = 'left'; ctx.fillText(r[0], -w / 2 + 56, y);
    ctx.textAlign = 'right'; ctx.fillText(r[1], w / 2 - 56, y); ctx.restore(); });
  const tt = 0.5 + rows.length * step + 0.2, tk = pr(ct, tt, 0.9);
  if (tk > 0 && c.total) { const y = h / 2 - 110, v = Math.round(c.total.value * ease(tk));
    font(700, 40, 'Georgia, serif'); ctx.fillStyle = '#2a2116'; ctx.textAlign = 'left'; ctx.fillText(c.total.label || 'DEBT', -w / 2 + 56, y);
    font(900, 92, 'Inter', '-2px'); ctx.fillStyle = '#c0202f'; ctx.textAlign = 'right'; ctx.fillText((c.total.prefix || '£') + v.toLocaleString('en-GB'), w / 2 - 56, y + 4);
    if (tk >= 1) { const uk = pr(ct, tt + 0.9, 0.3); ctx.strokeStyle = '#c0202f'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(w / 2 - 430, y + 62); ctx.lineTo(w / 2 - 430 + 380 * uk, y + 62 + 6 * Math.sin(uk * 3)); ctx.stroke(); } }
  ctx.restore();
};
CARDS.ledger.noSlide = true;

// Shirt flip (backlog "shirt morph", built): a big shirt spins round and comes back as another kit, with the club name changing underneath.
// {type: "shirtflip", from: {color, color2, name}, to: {color, color2, name}, flipT|flipAt, size}
CARDS.shirtflip = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.45)), ft = c.flipT != null ? c.flipT : 1.2, fk = ease(pr(ct, ft, 0.7)), size = c.size || 520;
  if (k <= 0) return;
  const ang = fk * Math.PI * 3, sx = Math.cos(ang), cur = fk < 0.5 ? c.from : c.to, glow = fk >= 1 ? Math.max(0, 1 - (ct - ft - 0.7) / 0.5) : 0;
  ctx.save(); ctx.translate(cx, cy + Math.sin(ct * 2) * 6); ctx.scale(k, k);
  if (glow > 0) { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size); g.addColorStop(0, `rgba(255,255,255,${0.7 * glow})`); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(-size, -size, 2 * size, 2 * size); }
  ctx.save(); ctx.scale(Math.abs(sx) < 0.06 ? 0.06 : sx, 1); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  drawShirtIcon(0, 0, size, cur.color, cur.color2); ctx.restore();
  font(900, 66, 'Inter', '-1px'); const tw = ctx.measureText(cur.name).width + 70, pk = fk >= 1 ? 1 + 0.08 * Math.sin(Math.min(1, (ct - ft - 0.7) / 0.3) * Math.PI) : 1;
  ctx.save(); ctx.translate(0, size * 0.62); ctx.scale(pk, pk); ctx.fillStyle = 'rgba(8,10,15,0.85)'; rrect(-tw / 2, -52, tw, 104, 22); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(cur.name, 0, 4); ctx.restore();
  ctx.restore();
};
CARDS.shirtflip.noSlide = true;

// Career path: a winding road of club stops; a marker travels to each stop as it's named and a result chip pops beside it.
// {type: "career", title, items: [{name, color, result, good, t|at}]} (an item without t is already reached)
CARDS.career = function (c, ct, cx, cy) {
  const I = c.items, n = I.length, w = c.w || 900, rh = c.rowH || 200, h = n * rh + 150, k = eOut(pr(ct, 0, 0.4));
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy + (1 - k) * 40); ctx.scale(1 + 0.022 * ct, 1 + 0.022 * ct);
  ctx.fillStyle = 'rgba(8,10,15,0.84)'; rrect(-w / 2, -h / 2, w, h, 28); ctx.fill();
  if (c.title) { font(600, 24, 'Mono', '5px'); ctx.fillStyle = '#c9ced6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.title.toUpperCase(), 0, -h / 2 + 48); }
  const P = i => [(i % 2 ? 1 : -1) * w * 0.3 * 0 - w / 2 + 110, -h / 2 + 130 + i * rh + rh * 0.3];
  const arr = i => I[i].t == null ? -1 : I[i].t;   // -1 = already there
  let prog = 0; for (let i = 0; i < n; i++) { const t = arr(i); prog = Math.max(prog, t < 0 ? i : (ct >= t ? i - 1 + ease(pr(ct, t, 0.6)) : -1)); }
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.setLineDash([2, 22]);
  ctx.beginPath(); ctx.moveTo(...P(0)); for (let i = 1; i < n; i++) ctx.lineTo(...P(i)); ctx.stroke(); ctx.setLineDash([]);
  if (prog > 0) { ctx.strokeStyle = '#f1c453'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(...P(0)); const f = Math.floor(prog);
    for (let i = 1; i <= f; i++) ctx.lineTo(...P(i)); if (f < n - 1) { const a = P(f), b2 = P(f + 1); ctx.lineTo(lerp(a[0], b2[0], prog - f), lerp(a[1], b2[1], prog - f)); } ctx.stroke(); }
  I.forEach((it, i) => {
    const [x, y] = P(i), t = arr(i), on = t < 0 || ct >= t + 0.5, pk = t < 0 ? 1 : eBack(pr(ct, t + 0.5, 0.3));
    ctx.fillStyle = on ? (it.color || '#888') : 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(x, y, 44, 0, 7); ctx.fill();
    ctx.strokeStyle = on ? '#fff' : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 44, 0, 7); ctx.stroke();
    font(800, 44, 'Inter', '-1px'); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = on ? '#f4f2ec' : '#6f7684'; ctx.fillText(it.name, x + 76, y - 22);
    if (it.sub) { font(500, 23, 'Mono', '2px'); ctx.fillStyle = '#8d94a1'; ctx.fillText(it.sub.toUpperCase(), x + 78, y - 64); }
    if (on && it.result && pk > 0) { font(800, 28, 'Inter', '1px'); const tw = ctx.measureText(it.result).width + 36;
      ctx.save(); ctx.translate(x + 76, y + 34); ctx.scale(pk, pk); ctx.fillStyle = it.good ? '#1f8a4c' : '#d6283b'; rrect(0, -24, tw, 48, 24); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(it.result, 18, 2); ctx.restore(); }
  });
  if (prog >= 0) { const f = Math.min(n - 1, Math.floor(prog)), a = P(f), b2 = P(Math.min(n - 1, f + 1)), x = lerp(a[0], b2[0], prog - f), y = lerp(a[1], b2[1], prog - f);
    ctx.fillStyle = '#f1c453'; ctx.shadowColor = '#f1c453'; ctx.shadowBlur = 24; ctx.beginPath(); ctx.arc(x, y, 18 + 3 * Math.sin(ct * 8), 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
  ctx.restore();
};
CARDS.career.noSlide = true;

// Leaky bucket: footballs pour out of holes in a bucket while a counter races, for goals conceded.
// {type: "leak", value: 19, label, sub, dur, color}
CARDS.leak = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.45)), n = c.value || 10, dur = c.dur || 2.4, col = c.color || '#da291c', t0 = 0.4;
  if (k <= 0) return;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  const R = rng(c.seed || 6); let out = 0;
  const holes = [[-120, 40], [110, 10], [-40, 120], [70, 130], [0, 30]];
  for (let i = 0; i < n; i++) { const t = t0 + i / n * dur, a = ct - t, hl = holes[i % holes.length], vx = (hl[0] < 0 ? -1 : 1) * (120 + R() * 160), wob = R();
    if (a < 0) continue; out++;
    const x = hl[0] + vx * a, y = hl[1] + 620 * a * a - 60 * a; if (y > 620) continue;
    ctx.save(); ctx.globalAlpha *= Math.max(0, 1 - a / 1.3); drawBall(x, y, 30 + wob * 6); ctx.restore(); }
  const sway = Math.sin(ct * 3) * 0.03; ctx.save(); ctx.rotate(sway);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14;
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-230, -150); ctx.lineTo(230, -150); ctx.lineTo(170, 190); ctx.lineTo(-170, 190); ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.moveTo(-230, -150); ctx.lineTo(-150, -150); ctx.lineTo(-115, 190); ctx.lineTo(-170, 190); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f2ec'; rrect(-250, -180, 500, 44, 22); ctx.fill();
  ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(0, -170, 230, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  for (const hl of holes) { ctx.fillStyle = '#0b0d12'; ctx.beginPath(); ctx.ellipse(hl[0] * 0.9, hl[1] * 0.75 + 10, 26, 22, 0, 0, 7); ctx.fill(); }
  if (c.sub) { font(800, 34, 'Inter', '3px'); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.sub.toUpperCase(), 0, -90); }
  ctx.restore();
  font(900, 210, 'Inter', '-6px'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; const g = ctx.createLinearGradient(0, 260, 0, 440); g.addColorStop(0, '#ff8a94'); g.addColorStop(1, '#d6283b');
  ctx.fillStyle = g; ctx.shadowColor = 'rgba(214,40,59,0.5)'; ctx.shadowBlur = 30; ctx.fillText(String(Math.min(n, out)), 0, 440); ctx.shadowBlur = 0;
  if (c.label) { font(600, 26, 'Mono', '5px'); ctx.fillStyle = '#e6e8ec'; ctx.fillText(c.label.toUpperCase(), 0, 496); }
  ctx.restore();
};
CARDS.leak.noSlide = true;

// Verdict gauge: a half-dial with labelled zones; the needle swings wildly, then settles on the verdict.
// {type: "gauge", title, zones: [{label, color}], value: 0–1 (where the needle lands), settleT|settleAt, verdict}
CARDS.gauge = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.45)), R0 = c.r || 360, Z = c.zones, st = c.settleT != null ? c.settleT : 1.6;
  if (k <= 0) return;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  ctx.fillStyle = 'rgba(8,10,15,0.84)'; rrect(-R0 - 70, -R0 - 120, 2 * R0 + 140, R0 + 300, 30); ctx.fill();
  if (c.title) { font(600, 24, 'Mono', '5px'); ctx.fillStyle = '#c9ced6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.title.toUpperCase(), 0, -R0 - 74); }
  Z.forEach((z, i) => { const a0 = Math.PI + i / Z.length * Math.PI, a1 = Math.PI + (i + 1) / Z.length * Math.PI;
    ctx.strokeStyle = z.color; ctx.lineWidth = 70; ctx.beginPath(); ctx.arc(0, 0, R0 - 35, a0 + 0.012, a1 - 0.012); ctx.stroke();
    const am = (a0 + a1) / 2; ctx.save(); ctx.translate(Math.cos(am) * (R0 - 35), Math.sin(am) * (R0 - 35)); ctx.rotate(am + Math.PI / 2);
    font(800, 25, 'Inter', '1px'); ctx.fillStyle = '#0d1016'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(z.label.toUpperCase(), 0, 2); ctx.restore(); });
  const sk = pr(ct, st, 0.9), wild = 0.5 + 0.42 * Math.sin(ct * 5.2) * Math.cos(ct * 1.7), v = lerp(wild, c.value, sk >= 1 ? 1 : eOut(sk)) + (sk >= 1 ? 0.006 * Math.sin(ct * 9) : 0), an = Math.PI + v * Math.PI;
  ctx.strokeStyle = '#f4f2ec'; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(an) * (R0 - 90), Math.sin(an) * (R0 - 90)); ctx.stroke();
  ctx.fillStyle = '#f4f2ec'; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.fill();
  if (c.verdict && sk > 0.6) { const vk = eBack(pr(ct, st + 0.55, 0.3)); font(900, 60, 'Inter', '-1px'); const tw = ctx.measureText(c.verdict).width + 60;
    ctx.save(); ctx.translate(0, 100); ctx.scale(vk, vk); ctx.fillStyle = c.verdictColor || '#f1c453'; rrect(-tw / 2, -46, tw, 92, 20); ctx.fill();
    ctx.fillStyle = '#0d1016'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.verdict, 0, 4); ctx.restore(); }
  ctx.restore();
};
CARDS.gauge.noSlide = true;

// Team sheet (backlog "formation" item, built): a pitch card where the players pop into formation one by one, with an optional empty,
// pulsing slot for the man left out. {type: "lineup", title, items: [{name, x, y, color, text, t|at}], empty: {x, y, label, t|at}, w, instant}
// x, y are 0–1 on the pitch (y 0 = attacking end at the top).
CARDS.lineup = function (c, ct, cx, cy) {
  const w = c.w || 800, h = w * 1.22, k = eBack(pr(ct, 0, 0.45)), sc = w / 800;
  if (k <= 0) return;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k * (1 + 0.012 * ct), k * (1 + 0.012 * ct)); ctx.rotate(c.tilt != null ? c.tilt : -0.015);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#12301c'; rrect(-w / 2, -h / 2, w, h, 26 * sc); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.save(); rrect(-w / 2, -h / 2, w, h, 26 * sc); ctx.clip();
  for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? '#1f6b3a' : '#237a41'; ctx.fillRect(-w / 2, -h / 2 + i * h / 8, w, h / 8); }
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 4 * sc; const m = 26 * sc;
  ctx.strokeRect(-w / 2 + m, -h / 2 + m, w - 2 * m, h - 2 * m);
  ctx.strokeRect(-w * 0.28, -h / 2 + m, w * 0.56, h * 0.15); ctx.strokeRect(-w * 0.12, -h / 2 + m, w * 0.24, h * 0.055);
  ctx.beginPath(); ctx.arc(0, h / 2 - m, w * 0.16, Math.PI, 2 * Math.PI); ctx.stroke();
  ctx.restore();
  if (c.title) { font(800, 30 * sc, 'Inter', `${3 * sc}px`); const tw = ctx.measureText(c.title.toUpperCase()).width + 44 * sc;
    ctx.fillStyle = '#0d1016'; rrect(-tw / 2, -h / 2 - 30 * sc, tw, 60 * sc, 30 * sc); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.title.toUpperCase(), 0, -h / 2 + 2 * sc); }
  const r = (c.r || 40) * sc;
  (c.items || []).forEach((it, i) => {
    const tt = it.t != null ? it.t : 0.25 + i * 0.07; if (!c.instant && ct <= tt) return;
    const pk = c.instant ? 1 : eBack(pr(ct, tt, 0.28));
    const x = (it.x - 0.5) * (w - 2 * m), y = (it.y - 0.5) * (h - 2 * m), hot = !c.instant && it.t != null && ct - it.t < 0.9;
    ctx.save(); ctx.translate(x, y + Math.sin(ct * 2 + i) * 2 * sc); ctx.scale(pk, pk);
    if (hot) { ctx.strokeStyle = '#f1c453'; ctx.lineWidth = 5 * sc; ctx.globalAlpha = 1 - (ct - it.t) / 0.9; ctx.beginPath(); ctx.arc(0, 0, r + (ct - it.t) * 60 * sc, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(2 * sc, 5 * sc, r, 0, 7); ctx.fill();
    ctx.fillStyle = it.color || '#f4f4f2'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3 * sc; ctx.beginPath(); ctx.arc(0, 0, r - 5 * sc, 0, 7); ctx.stroke();
    if (it.warnT != null && ct >= it.warnT) { const pu = 1 + 0.08 * Math.sin((ct - it.warnT) * 7); ctx.save(); ctx.setLineDash([10 * sc, 8 * sc]); ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 6 * sc; ctx.beginPath(); ctx.arc(0, 0, (r + 14 * sc) * pu, 0, 7); ctx.stroke(); ctx.restore(); }
    if (it.ovr != null) { font(900, r * 0.92, 'Inter', '-1px'); ctx.fillStyle = it.ink || '#14110a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(it.ovr), 0, r * 0.06); }   // a rating inside the disc
    font(700, 21 * sc, 'Inter'); const nw = ctx.measureText(it.name).width + 22 * sc;
    ctx.fillStyle = 'rgba(13,16,22,0.92)'; rrect(-nw / 2, r + 6 * sc, nw, 32 * sc, 16 * sc); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(it.name, 0, r + 23 * sc);
    ctx.restore();
  });
  if (c.empty) { const e = c.empty, ek = c.instant && e.t == null ? 1 : eBack(pr(ct, e.t != null ? e.t : 1.2, 0.3));
    if (ek > 0) { const x = (e.x - 0.5) * (w - 2 * m), y = (e.y - 0.5) * (h - 2 * m), pu = 1 + 0.1 * Math.sin(ct * 7);
      ctx.save(); ctx.translate(x, y); ctx.scale(ek * pu, ek * pu);
      ctx.fillStyle = 'rgba(214,40,59,0.22)'; ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, 7); ctx.fill();
      ctx.setLineDash([10 * sc, 8 * sc]); ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 5 * sc; ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      font(800, 44 * sc, 'Inter'); ctx.fillStyle = '#ff4d5e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, 3 * sc);
      if (e.label) { font(800, 23 * sc, 'Inter', `${2 * sc}px`); const nw = ctx.measureText(e.label.toUpperCase()).width + 26 * sc;
        ctx.fillStyle = '#d6283b'; rrect(-nw / 2, r * 1.15 + 8 * sc, nw, 36 * sc, 18 * sc); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(e.label.toUpperCase(), 0, r * 1.15 + 27 * sc); }
      ctx.restore(); } }
  ctx.restore();
};
CARDS.lineup.noSlide = true;

// Ballot box: voting slips fly in and drop through the slot while the box bounces. {type: "ballot", title, sub, color, n, dur, shiftX}
CARDS.ballot = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.4)), col = c.color || '#f1c453', n = c.n || 16, dur = c.dur || 2.2, bw = c.w || 340, bh = bw * 0.8;
  if (k <= 0) return;
  let bounce = 0; const R = rng(c.seed || 12);
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
  const slips = [];
  for (let i = 0; i < n; i++) { const t0 = 0.35 + i / n * dur, a = (ct - t0) / 0.55, sx = (R() - 0.5) * 700, sy = -(c.drop != null ? c.drop : 520) - R() * 260, rot = (R() - 0.5) * 2;
    if (a > 0 && a < 1) slips.push({ a, sx, sy, rot }); if (a >= 1 && a < 1.3) bounce = Math.max(bounce, 1 - (a - 1) / 0.3); }
  for (const sl of slips) { const e = sl.a * sl.a, x = lerp(sl.sx, 0, eOut(sl.a)), y = lerp(sl.sy, -bh / 2 - 6, e);
    ctx.save(); if (c.drop != null) ctx.globalAlpha *= pr(sl.a, 0, 0.25); ctx.translate(x, y); ctx.rotate(sl.rot * (1 - sl.a)); ctx.scale(1, lerp(1, 0.35, pr(sl.a, 0.8, 0.2)));
    ctx.fillStyle = '#f7f3e8'; rrect(-52, -36, 104, 72, 8); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-6, 14); ctx.lineTo(22, -16); ctx.stroke(); ctx.restore(); }
  ctx.translate(0, bounce * 8);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#171a22'; rrect(-bw / 2, -bh / 2, bw, bh, 22); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.fillStyle = col; rrect(-bw / 2, -bh / 2, bw, 26, 13); ctx.fill();
  ctx.fillStyle = '#05060a'; rrect(-bw * 0.3, -bh / 2 + 6, bw * 0.6, 12, 6); ctx.fill();
  font(800, 40, 'Inter', '1px'); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText((c.title || 'VOTES').toUpperCase(), 0, -6);
  if (c.sub) { font(600, 23, 'Mono', '3px'); ctx.fillStyle = col; ctx.fillText(c.sub.toUpperCase(), 0, 50); }
  ctx.restore();
};
CARDS.ballot.noSlide = true;

// Photo finish: two bars race to a chequered line with the numbers counting; the loser stops just short and the gap is called out.
// {type: "photofinish", title, rows: [{name, value, color}] (winner first or second, either), floor, dur, suffix: "%", decimals: 1, gap: "0.8%", gapT|gapAt}
CARDS.photofinish = function (c, ct, cx, cy) {
  const w = c.w || 960, rows = c.rows, rh = 150, h = rows.length * rh + 130, k = eOut(pr(ct, 0, 0.4)), dur = c.dur || 1.8, dec = c.decimals != null ? c.decimals : 1;
  const mx = Math.max(...rows.map(r => r.value)), fl = c.floor != null ? c.floor : mx * 0.9, x0 = -w / 2 + 40, L = w - 270, t0 = 0.35;
  const gT = c.gapT != null ? c.gapT : t0 + dur + 0.25, done = ct > t0 + dur;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy + (1 - k) * 40);
  ctx.fillStyle = 'rgba(8,10,15,0.82)'; rrect(-w / 2, -h / 2, w, h, 26); ctx.fill();
  if (c.title) { font(600, 24, 'Mono', '5px'); ctx.fillStyle = '#c9ced6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.title.toUpperCase(), 0, -h / 2 + 46); }
  const fx = x0 + L;   // finish line
  for (let i = 0; i < Math.ceil((h - 110) / 16); i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? '#fff' : '#111'; ctx.fillRect(fx + j * 16, -h / 2 + 84 + i * 16, 16, 16); }
  const tips = [];
  rows.forEach((r, i) => {
    const y = -h / 2 + 100 + i * rh + rh / 2, frac = clamp((r.value - fl) / (mx - fl), 0, 1), e = ease(pr(ct, t0, dur));
    const wob = done ? 0 : Math.sin(ct * 9 + i * 2) * 0.012 * (1 - e), len = L * clamp(e * (0.25 + 0.75 * frac) + wob + (e >= 1 ? 0 : 0), 0, 1) * (e < 1 ? 1 : 1);
    const full = L * (0.25 + 0.75 * frac), cur = Math.min(full, Math.max(0, len / (0.25 + 0.75 * frac) * (0.25 + 0.75 * frac)));
    font(800, 34, 'Inter'); ctx.fillStyle = '#f4f2ec'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(r.name, x0, y - 44);
    ctx.fillStyle = 'rgba(255,255,255,0.08)'; rrect(x0, y - 16, L, 44, 22); ctx.fill();
    ctx.fillStyle = r.color || '#6cabdd'; rrect(x0, y - 16, Math.max(44, cur), 44, 22); ctx.fill();
    drawBall(x0 + Math.max(44, cur) - 4, y + 6, 26);
    font(800, 44, 'Inter', '-1px'); ctx.textAlign = 'right'; ctx.fillStyle = done && r.value === mx ? '#f1c453' : '#f4f2ec';
    ctx.fillText((r.value * e).toFixed(dec) + (c.suffix != null ? c.suffix : '%'), w / 2 - 30, y + 8);
    tips.push([x0 + Math.max(44, cur), y + 6]);
  });
  if (done) { const fk = 1 - pr(ct, t0 + dur, 0.35); if (fk > 0) { ctx.fillStyle = `rgba(255,255,255,${0.6 * fk})`; rrect(-w / 2, -h / 2, w, h, 26); ctx.fill(); } }
  if (c.gap && ct >= gT && tips.length > 1) { const gk = eBack(pr(ct, gT, 0.3)), a = tips.reduce((p, q) => p[0] < q[0] ? p : q), bx = (a[0] + fx) / 2 + 14, pu = 1 + 0.08 * Math.sin(ct * 8);
    ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 6; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(a[0] + 22, a[1] - 60); ctx.lineTo(a[0] + 22, a[1] + 60); ctx.stroke(); ctx.setLineDash([]);
    ctx.save(); ctx.translate(bx + 10, a[1]); ctx.scale(gk * pu, gk * pu); font(900, 46, 'Inter'); const tw = ctx.measureText(c.gap).width + 40;
    ctx.fillStyle = '#d6283b'; rrect(-tw / 2, -32, tw, 64, 14); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.gap, 0, 3); ctx.restore(); }
  ctx.restore();
};
CARDS.photofinish.noSlide = true;

// Cross-off calendar (backlog item, built): a wall-calendar month whose days get crossed off one by one, for bans, suspensions, waits and countdowns.
// {type: "crossoff", title: "SUSPENDED", days: 30, cols: 6, crossT|crossAt (when the crossing starts), dur (s for all days), color, caption ("{n} days"), dx}
CARDS.crossoff = function (c, ct, cx, cy) {
  const days = c.days || 30, cols = c.cols || 6, rows = Math.ceil(days / cols), cell = c.cell || 104, w = cols * cell + 60, hh = 120, h = hh + rows * cell + 140;
  const k = eBack(pr(ct, 0, 0.45)), col = c.color || '#d6283b', t0 = c.crossT != null ? c.crossT : 0.5, dur = c.dur || 1.6;
  if (k <= 0) return;
  const done = Math.floor(clamp((ct - t0) / dur, 0, 1) * days), fin = ct > t0 + dur, sh = fin ? Math.max(0, 1 - (ct - t0 - dur) / 0.3) * 7 * Math.sin(ct * 80) : 0;
  ctx.save(); ctx.translate(cx + (c.dx || 0) + sh, cy); ctx.scale(k, k); ctx.rotate(-0.025 + 0.012 * Math.sin(ct * 1.4));
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#f4efe2'; rrect(-w / 2, -h / 2, w, h, 18); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.save(); rrect(-w / 2, -h / 2, w, h, 18); ctx.clip(); ctx.fillStyle = col; ctx.fillRect(-w / 2, -h / 2, w, hh); ctx.restore();
  for (const hx of [-w / 4, w / 4]) { ctx.fillStyle = '#2a2116'; ctx.beginPath(); ctx.arc(hx, -h / 2 + 4, 13, 0, 7); ctx.fill(); ctx.strokeStyle = '#c9c2b0'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(hx, -h / 2 - 8, 16, Math.PI * 0.9, Math.PI * 2.1); ctx.stroke(); }
  font(800, 50, 'Inter', '3px'); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText((c.title || 'SUSPENDED').toUpperCase(), 0, -h / 2 + hh / 2 + 6);
  for (let i = 0; i < days; i++) {
    const x = -w / 2 + 30 + (i % cols + 0.5) * cell, y = -h / 2 + hh + 22 + (Math.floor(i / cols) + 0.5) * cell;
    ctx.strokeStyle = 'rgba(42,33,22,0.14)'; ctx.lineWidth = 2; ctx.strokeRect(x - cell / 2 + 5, y - cell / 2 + 5, cell - 10, cell - 10);
    font(700, 38, 'Inter'); ctx.fillStyle = i < done ? 'rgba(42,33,22,0.35)' : '#2a2116'; ctx.fillText(String(i + 1), x, y + 2);
    const xk = pr(ct, t0 + i / days * dur, 0.14);
    if (xk > 0) { const q = cell * 0.3; ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(x - q, y - q); ctx.lineTo(x - q + 2 * q * Math.min(1, xk * 2), y - q + 2 * q * Math.min(1, xk * 2));
      if (xk > 0.5) { const u = (xk - 0.5) * 2; ctx.moveTo(x + q, y - q); ctx.lineTo(x + q - 2 * q * u, y - q + 2 * q * u); } ctx.stroke(); }
  }
  font(800, 46, 'Inter', '-1px'); ctx.fillStyle = fin ? col : '#2a2116';
  ctx.fillText((c.caption || '{n} days').replace('{n}', Math.max(done, fin ? days : done)), 0, h / 2 - 52);
  ctx.restore();
};
CARDS.crossoff.noSlide = true;

// Phone (the "it happened in a video / a post" moment): a smartphone slides up showing a video post with the player drawn inside,
// a running timer, a progress bar and hearts floating up. We never put words in a real person's mouth: the caption is a plain fact.
// {type: "phone", player: {...}, caption: "5 Nov 2026 · retirement announced", tag: "VIDEO", w, h, bg: [c1, c2], hearts: true}
CARDS.phone = function (c, ct, cx, cy) {
  const w = c.w || 470, h = c.h || 860, k = eBack(pr(ct, 0, 0.55)), bz = 16;
  if (k <= 0) return;
  ctx.save(); ctx.translate(cx, cy + (1 - k) * 900); ctx.rotate((c.tilt != null ? c.tilt : 0.045) * (1 + 0.25 * Math.sin(ct * 1.6)));
  const z = 1 + 0.02 * ct; ctx.scale(z, z);
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 22;
  ctx.fillStyle = '#0c0d11'; rrect(-w / 2, -h / 2, w, h, 54); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#3a3d47'; ctx.lineWidth = 4; rrect(-w / 2, -h / 2, w, h, 54); ctx.stroke();
  const sw = w - 2 * bz, shh = h - 2 * bz;
  ctx.save(); rrect(-sw / 2, -shh / 2, sw, shh, 40); ctx.clip();
  const bg = c.bg || ['#2a2f3a', '#0d0f14'], g = ctx.createLinearGradient(0, -shh / 2, 0, shh / 2); g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]);
  ctx.fillStyle = g; ctx.fillRect(-sw / 2, -shh / 2, sw, shh);
  const p = Object.assign({ front: true, chest: true }, c.player);
  drawPlayer(0, shh * 0.98, shh * 1.3, p, ct, 0, 1);
  const sd = ctx.createLinearGradient(0, shh * 0.1, 0, shh / 2); sd.addColorStop(0, 'rgba(8,9,12,0)'); sd.addColorStop(1, 'rgba(8,9,12,0.92)'); ctx.fillStyle = sd; ctx.fillRect(-sw / 2, 0, sw, shh / 2);
  // top bar: live dot, tag, timer
  const sec = Math.floor(ct * 1.0), tm = `0:${String(sec % 60).padStart(2, '0')}`;
  ctx.fillStyle = Math.sin(ct * 7) > 0 ? '#ff3b4a' : '#7a1c24'; ctx.beginPath(); ctx.arc(-sw / 2 + 40, -shh / 2 + 78, 9, 0, 7); ctx.fill();
  font(800, 24, 'Inter', '3px'); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText((c.tag || 'VIDEO').toUpperCase(), -sw / 2 + 60, -shh / 2 + 80);
  font(700, 24, 'Mono'); ctx.textAlign = 'right'; ctx.fillText(tm, sw / 2 - 34, -shh / 2 + 80);
  // caption + progress
  if (c.caption) { font(700, 27, 'Inter'); ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; String(c.caption).split('\n').forEach((l, j) => ctx.fillText(l, -sw / 2 + 32, shh / 2 - 118 + j * 36)); }
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; rrect(-sw / 2 + 32, shh / 2 - 46, sw - 64, 7, 4); ctx.fill();
  ctx.fillStyle = '#fff'; rrect(-sw / 2 + 32, shh / 2 - 46, (sw - 64) * Math.min(1, 0.08 + ct * 0.16), 7, 4); ctx.fill();
  // hearts floating up the right side
  if (c.hearts !== false) { const R = rng(5); for (let i = 0; i < 14; i++) { const t0 = 0.5 + i * 0.28 + R() * 0.2, a = ct - t0, dx = (R() - 0.5) * 50; if (a < 0 || a > 1.8) continue;
    const hx = sw / 2 - 58 + dx + Math.sin(a * 5 + i) * 12, hy = shh / 2 - 170 - a * 300, hs = 15 + 9 * Math.sin(Math.min(1, a * 4) * Math.PI / 2);
    ctx.save(); ctx.globalAlpha *= Math.max(0, 1 - a / 1.8); ctx.fillStyle = i % 3 ? '#ff4d6a' : '#ffffff'; ctx.translate(hx, hy); ctx.beginPath();
    ctx.moveTo(0, hs * 0.9); ctx.bezierCurveTo(-hs * 1.5, -hs * 0.3, -hs * 0.6, -hs * 1.2, 0, -hs * 0.4); ctx.bezierCurveTo(hs * 0.6, -hs * 1.2, hs * 1.5, -hs * 0.3, 0, hs * 0.9); ctx.fill(); ctx.restore(); } }
  ctx.restore();
  ctx.fillStyle = '#0c0d11'; rrect(-56, -h / 2 + bz + 12, 112, 30, 15); ctx.fill();   // camera island
  ctx.restore();
};
CARDS.phone.noSlide = true;

// VAR offside check: the shot holds while two lines draw across the real pitch (drawn on the grass, under the players):
// blue for the last defender (def = z in metres), red for the attacker (att), then the gap between them glows.
// {type: "varlines", att, def, x0, x1, dur, gapAt (s, card time), label: "VAR · CHECKING OFFSIDE", y}
CARDS.varlines = function (c, ct, cx, cy) {
  const dur = c.dur || 0.7, x0 = c.x0 != null ? c.x0 : -34, x1 = c.x1 != null ? c.x1 : 34;
  if (c._under) {
    if (!S.cam) return;
    const P = (x, z) => { const v = toCam(S.cam, [x, 0.04, z]); return v[2] < NEAR ? null : proj(v); };
    const line = (z, col, t0) => {
      const k = ease(pr(ct - t0, 0, dur)); if (k <= 0) return;
      const pts = []; for (let i = 0; i <= 24; i++) { const q = P(lerp(x0, lerp(x0, x1, k), i / 24), z); if (q) pts.push(q); }
      if (pts.length < 2) return;
      ctx.save(); ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(...pts[0]); for (const q of pts.slice(1)) ctx.lineTo(...q); ctx.stroke(); ctx.restore();
    };
    const gk = pr(ct - (c.gapAt != null ? c.gapAt : dur * 2 + 0.2), 0, 0.4);
    if (gk > 0) {   // the offside gap
      const a = [P(x0, c.def), P(x1, c.def), P(x1, c.att), P(x0, c.att)];
      if (a.every(Boolean)) { ctx.save(); ctx.globalAlpha = gk * (0.35 + 0.15 * Math.sin(ct * 8)); ctx.fillStyle = c.gapColor || '#ff3b4a';
        ctx.beginPath(); ctx.moveTo(...a[0]); a.slice(1).forEach(q => ctx.lineTo(...q)); ctx.closePath(); ctx.fill(); ctx.restore(); }
    }
    line(c.def, c.defColor || '#3fa0ff', 0);
    line(c.att, c.attColor || '#ff3b4a', dur + 0.1);
    return;
  }
  if (c.label === false) return;   // the on-screen VAR badge
  const k = ease(pr(ct, 0, 0.35)), y = c.y || 640, txt = c.label || 'VAR · CHECKING OFFSIDE';
  ctx.save(); ctx.globalAlpha *= k; font(800, 34, 'Inter'); const w = ctx.measureText(txt).width + 90;
  rrect(W / 2 - w / 2, y - 34 + (1 - k) * 20, w, 68, 34); ctx.fillStyle = 'rgba(12,14,20,0.82)'; ctx.fill();
  ctx.fillStyle = (Math.sin(ct * 9) > 0) ? '#ff3b4a' : '#7a1c24'; ctx.beginPath(); ctx.arc(W / 2 - w / 2 + 36, y + (1 - k) * 20, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, W / 2 - w / 2 + 58, y + 2 + (1 - k) * 20);
  ctx.restore();
};
CARDS.varlines.noSlide = true;



// Dust puff on the pitch at a world point (a divot, a hard slide, a heavy landing): a scuffed turf patch stays on the grass (drawn under the players), brown dust flies up,
// a ring spreads on the ground and an optional label pill points at it. Built for videos/united-sporting (Bruno Fernandes's shot that hit a divot).
// {type: "puff", point: [x, 0, z], size (m, default 1), label: "DIVOT", labelColor, dur, seed}
CARDS.puff = function (c, ct, cx, cy) {
  if (!S.cam || !c.point) return;
  const q = toCam(S.cam, [c.point[0], 0.03, c.point[2]]); if (q[2] < NEAR) return;
  const s = proj(q), m = FOC / q[2], sz = c.size || 1;
  if (c._under) {   // the scuffed patch stays on the grass from the first frame of the puff
    const k = pr(ct, 0, 0.1); if (k <= 0) return;
    ctx.save(); ctx.translate(s[0], s[1]);
    ctx.fillStyle = 'rgba(62,38,20,0.96)'; ctx.beginPath(); ctx.ellipse(0, 0, m * 0.36 * sz * k, m * 0.36 * sz * 0.34 * k, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(122,86,50,0.95)'; ctx.beginPath(); ctx.ellipse(-m * 0.05 * sz, -m * 0.01 * sz, m * 0.2 * sz * k, m * 0.2 * sz * 0.32 * k, 0, 0, 7); ctx.fill();
    ctx.restore(); return;
  }
  if (ct < 0) return;
  const R = rng(c.seed || 11), life = 1.1;
  ctx.save();
  for (let i = 0; i < 30; i++) {   // dust: thrown up and out, falling back
    const a = R() * 6.283, sp = 0.5 + R() * 1.5, vy = 1.4 + R() * 2.8, t = ct - R() * 0.05, r0 = 0.05 + R() * 0.07; if (t < 0 || t > life) continue;
    const x = Math.cos(a) * sp * t, z = Math.sin(a) * sp * t * 0.35, y = vy * t - 4.4 * t * t; if (y < -0.02) continue;
    ctx.globalAlpha = Math.max(0, 1 - t / life) * 0.9; ctx.fillStyle = i % 3 ? 'rgb(150,112,72)' : 'rgb(96,68,40)';
    ctx.beginPath(); ctx.arc(s[0] + x * m * sz, s[1] + z * m * sz - y * m * sz, Math.max(1.5, m * r0 * sz * (1 - 0.5 * t / life)), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const rk = pr(ct, 0, 0.7); if (rk > 0 && rk < 1) {   // the ring spreading over the turf
    ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - rk)})`; ctx.lineWidth = Math.max(2, 7 * (1 - rk)); ctx.beginPath(); ctx.ellipse(s[0], s[1], m * 1.7 * sz * rk, m * 1.7 * sz * rk * 0.34, 0, 0, 7); ctx.stroke();
  }
  if (c.label) {   // the pill, with a leader to the spot
    const lk = eBack(pr(ct, 0.12, 0.3)); if (lk > 0) {
      font(900, 40, 'Inter', '2px'); const tw = ctx.measureText(c.label).width + 56, px = s[0] + (c.labelDx != null ? c.labelDx : 170), py = s[1] - (c.labelDy != null ? c.labelDy : 190);
      ctx.strokeStyle = c.labelColor || '#e9b949'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(px, py + 34 * lk); ctx.lineTo(s[0], s[1] - 8); ctx.stroke();
      ctx.save(); ctx.translate(px, py); ctx.scale(lk, lk); ctx.fillStyle = '#0c0e14'; rrect(-tw / 2, -34, tw, 68, 18); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = c.labelColor || '#e9b949'; rrect(-tw / 2, -34, tw, 68, 18); ctx.stroke();
      ctx.fillStyle = c.labelColor || '#e9b949'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.label, 0, 3); ctx.restore();
    }
  }
  ctx.restore();
};
CARDS.puff.noSlide = true;
// Penalty tracker (built for videos/united-sporting): a row of penalty slots. Each slams in on its word as a green tick (scored) or a red cross (saved or missed) with the minute, the
// taker and the result under it. {type: "pentrack", title: "PENALTIES", items: [{who: "SUÁREZ", min: "30'", state: "hit"|"miss"|"empty", result: "SAVED", t|at}], w, h}
// An item with no `t` is already there (a follow-up beat: repeat the card with the earlier ones instant); state "empty" is a dashed slot still to come.
CARDS.pentrack = function (c, ct, cx, cy) {
  const it = c.items || [], n = it.length; if (!n) return;
  const w = c.w || 900, h = c.h || 372, k0 = eOut(pr(ct, 0, 0.35)); if (k0 <= 0) return;
  ctx.save(); ctx.globalAlpha *= k0; ctx.translate(cx, cy + (1 - k0) * 30);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.fillStyle = 'rgba(8,10,15,0.92)'; rrect(-w / 2, -h / 2, w, h, 28); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  if (c.title) { font(600, 24, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.fillText(c.title.toUpperCase(), 0, -h / 2 + 40); }
  const gap = (w - 60) / n, X = i => -w / 2 + 30 + gap * (i + 0.5), r = 54, yc = -h / 2 + 136;
  it.forEach((m, i) => {
    const t = m.t != null ? m.t : -1, a0 = m.state === 'empty' || t >= 90 ? 0 : (t < 0 ? 1 : eBack(pr(ct, t, 0.32))), empty = a0 < 0.02, a = empty ? 0 : a0, ok = m.state === 'hit';
    const col = ok ? '#1f9d55' : '#d6283b';
    ctx.save(); ctx.translate(X(i), yc);
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.25)'; if (empty) ctx.setLineDash([10, 9]); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    if (a > 0) {
      ctx.save(); ctx.scale(a, a); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
      if (ok) { ctx.moveTo(-18, 2); ctx.lineTo(-5, 16); ctx.lineTo(20, -14); } else { ctx.moveTo(-15, -15); ctx.lineTo(15, 15); ctx.moveTo(15, -15); ctx.lineTo(-15, 15); }
      ctx.stroke(); ctx.restore();
      const g = t >= 0 ? pr(ct, t, 0.5) : 1;
      if (g > 0 && g < 1) { ctx.strokeStyle = col; ctx.globalAlpha = 1 - g; ctx.lineWidth = 8 * (1 - g) + 2; ctx.beginPath(); ctx.arc(0, 0, r + 6 + g * 40, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
    } else if (empty) { font(900, 44, 'Inter'); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillText('?', 0, 2); }
    ctx.restore();
    const ta = empty ? 0.4 : Math.min(1, a);
    ctx.save(); ctx.globalAlpha *= ta;
    font(600, 26, 'Mono', '2px'); ctx.fillStyle = '#8d94a1'; ctx.fillText(m.min || '', X(i), yc + r + 36);
    font(800, 36, 'Inter', '-0.5px'); ctx.fillStyle = '#f4f2ec'; ctx.fillText((m.who || '').toUpperCase(), X(i), yc + r + 78);
    if (m.result && !empty && a > 0.5) { font(800, 26, 'Inter', '1.5px'); const tw = ctx.measureText(m.result).width + 36; ctx.fillStyle = col; rrect(X(i) - tw / 2, yc + r + 100, tw, 42, 21); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(m.result, X(i), yc + r + 122); }
    ctx.restore();
  });
  ctx.restore();
};
CARDS.pentrack.noSlide = true;
// A sound with no picture: {type: "sound", name: "whistle"|"thud"|"impact"|"pop"|"crowd", at}.
CARDS.sound = function () {};
CARDS.sound.noSlide = true;

// VAR / referee-decision replay (built for videos/united-sporting): a TV monitor that lists what happened, step by step on the words, then slams a verdict.
// {type: "varcheck", title: "VAR · WHISTLE", steps: [{text, t|at, kind: "ball"|"whistle"|"goal"|"var"|"foul"|"card", color, tag}], verdict: {text: "NO GOAL", sub, color, t|at}, source, w, rowH, dx}
// A "whistle" step blows a whistle (sound and spreading sound waves) and glows gold; `tag` is a small pill at the end of the row ("TOO EARLY"). Facts only: say where they come from in `source`.
CARDS.varcheck = function (c, ct, cx, cy) {
  const steps = c.steps || [], w = c.w || 920, rh = c.rowH || 112, head = 128, foot = c.source ? 66 : 30, vh = c.verdict ? (c.verdictH || 250) : 0, h = head + steps.length * rh + vh + foot;
  const k = eBack(pr(ct, 0, 0.4)); if (k <= 0) return;
  const y0 = -h / 2, pu = 1 + 0.012 * ct;
  ctx.save(); ctx.translate(cx + (c.dx || 0), cy); ctx.scale(Math.min(1, k) * pu, Math.min(1, k) * pu); ctx.globalAlpha *= Math.min(1, k * 1.6);
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40; ctx.fillStyle = 'rgba(6,11,19,0.95)'; rrect(-w / 2, y0, w, h, 30); ctx.fill(); ctx.shadowColor = 'rgba(56,160,255,0.55)'; ctx.shadowBlur = 24;
  ctx.lineWidth = 4; ctx.strokeStyle = '#38a0ff'; rrect(-w / 2, y0, w, h, 30); ctx.stroke(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.save(); rrect(-w / 2, y0, w, h, 30); ctx.clip(); ctx.fillStyle = 'rgba(255,255,255,0.035)'; for (let yy = y0 + ((ct * 30) % 8); yy < y0 + h; yy += 8) ctx.fillRect(-w / 2, yy, w, 2); ctx.restore();   // scanlines
  // header: the VAR tag, the title, a blinking REVIEW dot
  const bdg = c.badge || 'VAR'; font(900, 40, 'Inter', '2px'); const bw = Math.max(108, ctx.measureText(bdg).width + 36);   // badge: 'VAR' by default; 'DATA' for a dispute that is not a referee's decision
  ctx.fillStyle = '#ffffff'; rrect(-w / 2 + 36, y0 + 34, bw, 60, 14); ctx.fill(); ctx.fillStyle = '#0a1f3a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(bdg, -w / 2 + 36 + bw / 2, y0 + 66);
  font(700, 28, 'Mono', '4px'); ctx.fillStyle = '#9ec9ff'; ctx.textAlign = 'left'; ctx.fillText(String(c.title || 'REVIEW').toUpperCase(), -w / 2 + 56 + bw, y0 + 66);
  ctx.fillStyle = Math.sin(ct * 8) > 0 ? '#ff3b4a' : '#7a1c24'; ctx.beginPath(); ctx.arc(w / 2 - 50, y0 + 66, 12, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(56,160,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w / 2 + 30, y0 + head - 14); ctx.lineTo(w / 2 - 30, y0 + head - 14); ctx.stroke();
  const colOf = st => st.color || (st.kind === 'whistle' ? '#f1c453' : st.kind === 'goal' ? '#2ecc71' : st.kind === 'foul' ? '#ff4d5e' : st.kind === 'card' ? '#f7d117' : '#38a0ff');
  steps.forEach((st, i) => {
    const t = st.t != null ? st.t : 0.5 + i * 0.7, a = eOut(pr(ct, t, 0.3)); if (a <= 0) return;
    const y = y0 + head + i * rh + rh / 2, ix = -w / 2 + 84, col = colOf(st), isW = st.kind === 'whistle';
    ctx.save(); ctx.globalAlpha *= a; ctx.translate((1 - a) * -70, 0);
    if (i > 0) { ctx.strokeStyle = 'rgba(158,201,255,0.35)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ix, y - rh + 34); ctx.lineTo(ix, y - 34); ctx.stroke(); }
    if (isW) { ctx.fillStyle = `rgba(241,196,83,${0.10 + 0.05 * Math.sin((ct - t) * 12)})`; rrect(-w / 2 + 20, y - rh / 2 + 8, w - 40, rh - 16, 22); ctx.fill(); }
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ix, y, 34, 0, 7); ctx.fill();
    ctx.save(); ctx.translate(ix, y); ctx.strokeStyle = '#fff'; ctx.fillStyle = '#fff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    if (st.kind === 'whistle') {   // the whistle: a round body, a mouthpiece and a ring, with sound waves spreading while it blows
      ctx.fillStyle = '#10151f'; ctx.beginPath(); ctx.arc(-4, 4, 13, 0, 7); ctx.fill(); ctx.fillRect(4, -2, 20, 11); ctx.beginPath(); ctx.arc(-8, -10, 6, 0, 7); ctx.strokeStyle = '#10151f'; ctx.stroke();
      const wv = pr(ct - t, 0, 0.9); for (let q = 0; q < 3; q++) { const f = (wv * 3 - q * 0.45); if (f > 0 && f < 1) { ctx.strokeStyle = `rgba(241,196,83,${1 - f})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(8, 2, 44 + f * 40, -0.7, 0.7); ctx.stroke(); } }
    } else if (st.kind === 'goal') {   // a goal frame with a net
      ctx.lineWidth = 3; ctx.strokeRect(-18, -14, 36, 26); ctx.lineWidth = 1.5; for (let g = -10; g <= 10; g += 7) { ctx.beginPath(); ctx.moveTo(g, -14); ctx.lineTo(g, 12); ctx.stroke(); } for (let g = -6; g <= 6; g += 6) { ctx.beginPath(); ctx.moveTo(-18, g); ctx.lineTo(18, g); ctx.stroke(); }
    } else if (st.kind === 'foul') {   // a flag-like hand: a raised arm
      ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-12, 16); ctx.lineTo(-2, -4); ctx.lineTo(10, -14); ctx.stroke(); ctx.beginPath(); ctx.arc(12, -16, 6, 0, 7); ctx.fill();
    } else if (st.kind === 'card') { ctx.fillStyle = '#f7d117'; rrect(-11, -17, 22, 34, 4); ctx.fill();
    } else if (st.kind === 'var') { font(900, 20, 'Inter', '1px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('VAR', 0, 2);
    } else { ctx.restore(); ctx.save(); drawBall(ix, y, 20); }
    ctx.restore();
    font(700, 40, 'Inter'); let fs = 40; const maxW = w - 180 - (st.tag ? 210 : 0); const tw = ctx.measureText(st.text).width; if (tw > maxW) { fs = 40 * maxW / tw; font(700, fs, 'Inter'); }
    ctx.fillStyle = isW ? '#f1c453' : '#f2f4f8'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(st.text, -w / 2 + 146, y + 2);
    if (st.tag) { const tk = eBack(pr(ct, t + 0.25, 0.3)); if (tk > 0) { font(900, 26, 'Inter', '1px'); const gw = ctx.measureText(st.tag).width + 36; ctx.save(); ctx.translate(w / 2 - 40 - gw / 2, y); ctx.scale(tk, tk);
      ctx.fillStyle = st.tagColor || '#d6283b'; rrect(-gw / 2, -24, gw, 48, 24); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(st.tag, 0, 2); ctx.restore(); } }
    ctx.restore();
  });
  if (c.verdict) {   // the verdict slams down
    const v = c.verdict, vt = v.t != null ? v.t : 0.5 + steps.length * 0.7 + 0.3, q = pr(ct, vt, 0.22); if (q > 0) {
      const sc = 1 + 1.5 * (1 - eOut(q)), sh = ct - vt < 0.4 ? Math.sin(ct * 90) * 9 * (1 - (ct - vt) / 0.4) : 0, col = v.color || '#ff4d5e', vy = y0 + head + steps.length * rh + vh / 2;
      ctx.save(); ctx.globalAlpha *= Math.min(1, q * 3); ctx.translate(sh, vy); ctx.rotate(-0.05); ctx.scale(sc, sc);
      font(900, v.size || 118, 'Inter', '3px'); const vw = ctx.measureText(v.text).width + 90;
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24; ctx.fillStyle = '#0b0d12'; rrect(-vw / 2, -70, vw, 140, 24); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
      ctx.lineWidth = 10; ctx.strokeStyle = col; rrect(-vw / 2, -70, vw, 140, 24); ctx.stroke(); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(v.text, 0, 6);
      if (v.sub) { font(800, 28, 'Inter', '2px'); const sw = ctx.measureText(v.sub.toUpperCase()).width + 44; ctx.fillStyle = 'rgba(8,10,15,0.92)'; rrect(-sw / 2, 74, sw, 52, 26); ctx.fill(); ctx.fillStyle = '#e6e8ec'; ctx.fillText(v.sub.toUpperCase(), 0, 101); }
      ctx.restore();
    }
  }
  if (c.source) { font(600, 20, 'Mono', '3px'); ctx.fillStyle = '#7d8ea6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(c.source).toUpperCase(), 0, y0 + h - 34); }
  ctx.restore();
};
CARDS.varcheck.noSlide = true;

// Newspaper front page that spins in (archive / reaction beats). Masthead is fictional: never imitate a real paper.
CARDS.newspaper = function (c, ct, cx, cy) {
  const k = eOut(pr(ct, 0, c.spin || 1.4)), sc = c.scale || 1;   // spin: seconds to spin in (user: 0.9 was too quick)
  if (k <= 0) return;
  const w = c.w || 760, h = c.h || 980;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(lerp(-Math.PI * (c.turns || 3), c.tilt != null ? c.tilt : -0.05, k));
  const drift = 1 + 0.035 * Math.max(0, ct - (c.spin || 1.4));   // keeps pushing in after it lands
  ctx.scale(lerp(0.05, sc, k) * drift, lerp(0.05, sc, k) * drift);
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#f1ece0'; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  const R = rng(9);
  for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(90,70,40,${R() * 0.06})`; ctx.fillRect(-w / 2 + R() * w, -h / 2 + R() * h, 2, 2); }
  const serif = 'Liberation Serif, DejaVu Serif, serif';
  ctx.fillStyle = '#16130e'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = `700 64px ${serif}`; ctx.fillText(c.masthead || 'THE FINAL WHISTLE', 0, -h / 2 + 90);
  ctx.fillRect(-w / 2 + 30, -h / 2 + 110, w - 60, 4);
  ctx.font = `500 20px Mono`; ctx.fillText((c.dateline || '').toUpperCase(), 0, -h / 2 + 140);
  ctx.fillRect(-w / 2 + 30, -h / 2 + 156, w - 60, 2);
  // headline: "\n" for lines, each auto-fitted to the page width (user: a long headline ran off the page)
  let hy = -h / 2 + 170;
  for (const l of String(c.headline || '').split('\n')) {
    ctx.font = `900 100px Inter`; const fs = Math.min(c.size || 300, 100 * (w - 70) / Math.max(1, ctx.measureText(l).width));
    ctx.font = `900 ${fs}px Inter`; ctx.fillStyle = c.color || '#16130e'; hy += fs * 0.86; ctx.fillText(l, 0, hy); hy += fs * 0.1;
  }
  ctx.fillStyle = '#16130e';
  const subY = hy + 64;
  String(c.sub || '').split('\n').forEach((l, i) => { ctx.font = `700 54px ${serif}`; const fs = Math.min(54, 54 * (w - 70) / Math.max(1, ctx.measureText(l).width)); ctx.font = `700 ${fs}px ${serif}`; ctx.fillText(l, 0, subY + i * 60); });
  ctx.fillStyle = 'rgba(22,19,14,0.35)';
  const top = subY + 60 * String(c.sub || '').split('\n').length + 10;
  for (let col = 0; col < 3; col++) for (let y = top; y < h / 2 - 40; y += 18) {
    const x0 = -w / 2 + 40 + col * (w - 80) / 3;
    ctx.fillRect(x0, y, (w - 80) / 3 - 24 - (R() < 0.15 ? 60 : 0), 7);
  }
  ctx.restore();
};
CARDS.newspaper.noSlide = true;

const ballSlow = u => (u < 0.55 ? u / 0.55 * 0.8 : 0.8 + 0.2 * eOut((u - 0.55) / 0.45));
function ballWorld(c, ct) {
  const k0 = pr(ct, 0, c.dur || 1.6), u = c.slowmo === false ? k0 : ballSlow(k0), [a, b, d] = c.points;
  return [0, 1, 2].map(i => (1 - u) ** 2 * a[i] + 2 * (1 - u) * u * b[i] + u * u * d[i]);
}
// Slow-motion ball path: the ball races along a curve, slows to a crawl near the end, leaves a trail, then the net flashes.
CARDS.ballpath = function (c, ct) {
  const dur = c.dur || 1.6, k0 = pr(ct, 0, dur);
  if (k0 <= 0 || (c.world && !S.cam)) return;
  if (k0 >= 1 && c.flash === false && c.hide !== false && c.saveBy == null) return;
  let P = c.points, r0 = c.r || 18, r1 = c.rEnd || 8, held = null;
  if (c.world) {
    const q = c.points.map(p => toCam(S.cam, p));
    if (q.some(v => v[2] < NEAR)) return;
    P = q.map(proj);
    r0 = Math.max(4, FOC * 0.11 / q[0][2]) * ballK(); r1 = Math.max(3, FOC * 0.11 / q[2][2]) * ballK();
    const kp = c.saveBy != null && S.cur && S.cur.playersArr[c.saveBy], an = kp && S.anchors[c.saveBy];
    if (kp && an) {   // a real save: the ball ends in the keeper's gloves at the moment of contact, then stays held as he falls
      const lt = S.t - S.cur.playersStart, contact = lt - ct + dur;
      const hands = t => { const h = rigHands(an.u, kp, t); return [an.x + (h[0][0] + h[1][0]) / 2, an.y + (h[0][1] + h[1][1]) / 2]; };
      const end = hands(Math.min(lt, contact));
      P = [P[0], P[1], end]; r1 = Math.max(3, an.u * 0.11 / 1.85 * 1.0) * ballK();
      if (k0 >= 1) held = hands(lt);
    }
  }
  if (held) { ctx.save(); drawBall(held[0], held[1], r1); ctx.restore(); return; }
  const slow = ballSlow;
  const at = u => { const a = P[0], b = P[1], d = P[2]; return [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * b[0] + u * u * d[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * b[1] + u * u * d[1]]; };
  const u = c.slowmo === false ? k0 : slow(k0);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 40; i++) {
    const v = Math.max(0, u - i * 0.012), p = at(v), q = at(Math.max(0, v - 0.012));
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - i / 40)})`; ctx.lineWidth = lerp(r0, r1, v) * 1.1 * (1 - i / 40);
    ctx.beginPath(); ctx.moveTo(...q); ctx.lineTo(...p); ctx.stroke();
  }
  for (let g = 3; g >= 1; g--) { const p = at(Math.max(0, u - g * 0.03)); ctx.globalAlpha = 0.18 * (4 - g); drawBall(p[0], p[1], lerp(r0, r1, u)); }
  ctx.globalAlpha = 1;
  const p = at(u); drawBall(p[0], p[1], lerp(r0, r1, u));
  const fk = pr(ct, dur, 0.5);
  if (c.flash !== false && fk > 0 && fk < 1) {
    const e = P[2], g = ctx.createRadialGradient(e[0], e[1], 0, e[0], e[1], 160 * fk + 20);
    g.addColorStop(0, `rgba(255,255,255,${0.8 * (1 - fk)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(e[0] - 200, e[1] - 200, 400, 400);
  }
  ctx.restore();
};
CARDS.ballpath.noSlide = true;
// Pass web: the ball pings from player to player, each pass leaving a line, with a pop per pass. Three looks:
//  - stadium (default): glowing lines on the grass, drawn under the players. Bind rigged players to it with player "web": k (node k)
//    or "webRival": j (they move for real, running when they move). "tokens": true draws top-down player discs instead (bird's-eye shots,
//    e.g. an "orbit" with h ≈ 40). Beat "camFollow": {h, back, side} makes a broadcast camera follow the ball.
//  - board: "chalk": a tactics chalkboard (screen card) with chalk O's, X's chasing the ball, and pass lines scratching in.
// nodes: [[x, z], ...] pitch metres; drift (m, players wander), pass (s per pass), trail, color, seed, loft (share of lofted passes),
// rivals: {nodes, color, chase} (opponents shuffle towards the ball); kit: {shirt, ring} and rivalKit for tokens;
// counter: from, to, dur, label, y (or counter: false). Chalk: w, h, area [x0, z0, x1, z1], zoom [from, to], follow (0–1).
function passSeq(c) {
  if (c._seq) return c._seq;
  if (c.play) {   // a real move: build up from the back, mostly forward and sideways, then recycle to the back and go again
    const R = rng(c.seed || 7), N = c.nodes, n = N.length, zs = N.map(q => q[1]), zmin = Math.min(...zs), zmax = Math.max(...zs);
    let cur = c.start != null ? c.start : zs.indexOf(zmin); const seq = [cur];
    for (let i = 0; i < 400; i++) {
      const z = N[cur][1], front = (z - zmin) / Math.max(1, zmax - zmin) > 0.75;
      let opts = N.map((q, j) => j).filter(j => j !== cur && Math.hypot(N[j][0] - N[cur][0], N[j][1] - N[cur][1]) < (c.reach || 22));
      if (front && R() < 0.6) opts = opts.filter(j => N[j][1] < z - 4);           // recycle it back
      else { const fw = opts.filter(j => N[j][1] > z - 2); if (fw.length && R() < 0.8) opts = fw; }   // play forward or across
      if (!opts.length) opts = N.map((q, j) => j).filter(j => j !== cur);
      if (seq.length > 1) { const nb = opts.filter(j => j !== seq[seq.length - 2]); if (nb.length) opts = nb; }   // no instant back-and-forth
      cur = opts[Math.floor(R() * opts.length)]; seq.push(cur);
    }
    return (c._seq = seq);
  }
  const R = rng(c.seed || 7), n = c.nodes.length, seq = [c.start || 0];
  for (let i = 0; i < 400; i++) { let j; do { j = Math.floor(R() * n); } while (j === seq[seq.length - 1]); seq.push(j); }
  return (c._seq = seq);
}
function webHash(j, k) { const x = Math.sin(j * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
function webNode(c, j, t) {   // each player wanders on his own rhythm (user: they moved as one block)
  const b = c.nodes[j], d = c.drift != null ? c.drift : 0, f1 = 0.45 + 0.5 * webHash(j, 1), f2 = 0.35 + 0.45 * webHash(j, 2), ph = webHash(j, 3) * 6.28;
  const push = c.push ? Math.min(c.pushMax || 8, c.push * Math.max(0, t)) : 0;   // the team squeezes up the pitch as the move goes on
  return [b[0] + d * (0.6 + 0.6 * webHash(j, 4)) * Math.sin(t * f1 + ph), b[1] + push + d * (0.5 + 0.5 * webHash(j, 5)) * Math.cos(t * f2 + ph * 1.3)];
}
function webDash(c, j, t) {   // play mode: after receiving, a player carries the ball forward a few metres, then eases back into shape
  if (!c.play || t < 0) return [0, 0];
  const pd = c.pass || 0.34, cf = c.carryFrac != null ? c.carryFrac : 0.45, seq = passSeq(c), cur = Math.floor(t / pd);
  let i = cur; while (i >= 0 && cur - i < 40 && seq[i] !== j) i--;
  if (i < 0 || seq[i] !== j) return [0, 0];
  const s = t - i * pd, rise = eOut(Math.min(1, s / (cf * pd))), decay = Math.exp(-Math.max(0, s - cf * pd) / 1.2);
  const C = c.carry != null ? c.carry : 3, a = (webHash(i, 31) - 0.5) * 1.2;
  return [Math.sin(a) * C * rise * decay, Math.cos(a) * C * rise * decay];
}
function webPos(c, j, t) { const n = webNode(c, j, t), d = webDash(c, j, t); return [n[0] + d[0], n[1] + d[1]]; }
function webPass(c, i) {   // where pass i starts and ends, and how high it travels
  const pd = c.pass || 0.34, seq = passSeq(c), R = rng(1000 + i * 7 + (c.seed || 7));
  if (c.play) {
    const cf = c.carryFrac != null ? c.carryFrac : 0.45;
    return { a: webPos(c, seq[i], (i + cf) * pd), b: webPos(c, seq[i + 1], (i + 1) * pd), arc: R() < (c.loft != null ? c.loft : 0.15) ? 2.2 : 0.1, bend: (R() - 0.5) * 0.35 };
  }
  return { a: webNode(c, seq[i], i * pd), b: webNode(c, seq[i + 1], (i + 1) * pd), arc: R() < (c.loft != null ? c.loft : 0.2) ? 2.4 : 0.15, bend: 0 };
}
function webCurve(P, u) {   // a point along a (slightly bent) pass on the ground
  const mx = (P.a[0] + P.b[0]) / 2, mz = (P.a[1] + P.b[1]) / 2, dx = P.b[0] - P.a[0], dz = P.b[1] - P.a[1];
  const cx = mx - dz * P.bend, cz = mz + dx * P.bend;
  return [(1 - u) ** 2 * P.a[0] + 2 * (1 - u) * u * cx + u * u * P.b[0], (1 - u) ** 2 * P.a[1] + 2 * (1 - u) * u * cz + u * u * P.b[1]];
}
function webBall(c, ct) {   // [x, y, z] of the ball and the pass index
  const pd = c.pass || 0.34, t = Math.max(0, ct);
  let cur = Math.floor(t / pd), k = t / pd - cur;
  if (c.stopAt != null && t >= c.stopAt) { cur = Math.floor(c.stopAt / pd); k = 1; }
  if (c.play) {
    const cf = c.carryFrac != null ? c.carryFrac : 0.45, seq = passSeq(c);
    if (k < cf) {   // at the receiver's feet, touched ahead as he carries it
      const q = webPos(c, seq[cur], t), d = webDash(c, seq[cur], t), dl = Math.hypot(d[0], d[1]) || 1, lead = 0.5 + 0.25 * Math.abs(Math.sin(t * 9));
      return { p: [q[0] + d[0] / dl * lead * Math.min(1, dl), 0.11, q[1] + d[1] / dl * lead * Math.min(1, dl) + (dl < 0.05 ? lead : 0)], cur, k: 0, carry: true };
    }
    const P = webPass(c, cur), u = (k - cf) / (1 - cf), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, g = webCurve(P, e);
    return { p: [g[0], 0.11 + P.arc * Math.sin(Math.PI * u), g[1]], cur, k: u };
  }
  const P = webPass(c, cur), e = eOut(k);
  return { p: [lerp(P.a[0], P.b[0], e), 0.11 + P.arc * Math.sin(Math.PI * k), lerp(P.a[1], P.b[1], e)], cur, k };
}
function webTackles(c) {   // play mode: now and then the nearest defender slides in on the man receiving it (deterministic, so any frame renders the same)
  if (c._tk) return c._tk;
  const pd = c.pass || 0.34, seq = passSeq(c), out = [], every = c.tackleEvery || 0.22;
  if (c.rivals && c.tackles !== false) for (let i = 3; i < 200; i++) {
    if (webHash(i, 41) > every) continue;
    const te = i * pd, r = webNode(c, seq[i], te);
    let best = -1, bd = 1e9; c.rivals.nodes.forEach((_, j) => { const q = webRivalBase(c, j, te), d = Math.hypot(q[0] - r[0], q[1] - r[1]); if (d < bd) { bd = d; best = j; } });
    if (best >= 0 && !out.some(o => o.j === best && Math.abs(o.te - te) < 2.5)) out.push({ te, j: best, i });
  }
  return (c._tk = out);
}
function webRival(c, j, t) {
  const base = webRivalBase(c, j, t);
  if (!c.play) return base;
  for (const tk of webTackles(c)) {
    if (tk.j !== j || t < tk.te - 0.7 || t > tk.te + 1.4) continue;
    const r = webPos(c, passSeq(c)[tk.i], Math.min(t, tk.te + 0.2)), w = t < tk.te ? eOut(pr(t, tk.te - 0.7, 0.7)) : 1 - eOut(pr(t, tk.te + 0.6, 0.8));
    return [lerp(base[0], r[0] + 0.9, w), lerp(base[1], r[1] + 0.4, w)];
  }
  return base;
}
function webRivalTackle(c, j, t) { if (!c.play) return null; for (const tk of webTackles(c)) if (tk.j === j && t >= tk.te - 0.45 && t <= tk.te + 0.75) return tk; return null; }
function webRivalBase(c, j, t) {   // opponents press individually: each reacts on its own delay, the nearest ones press hardest, the rest hold shape
  const R = c.rivals, b = R.nodes[j], ch = R.chase != null ? R.chase : 0.45;
  const lag = 0.3 + 0.8 * webHash(j, 7), ball = webBall(c, t - lag).p;
  const dist = Math.hypot(ball[0] - b[0], ball[2] - b[1]), pull = ch * (0.25 + 0.75 * Math.exp(-dist / 14)) * (0.7 + 0.5 * webHash(j, 8));
  const tx = ball[0] + (webHash(j, 9) - 0.5) * 6, tz = ball[2] + (webHash(j, 10) - 0.5) * 6 + 2.5;   // goal side of the ball, never on top of it
  const f1 = 0.6 + 0.6 * webHash(j, 11), f2 = 0.5 + 0.5 * webHash(j, 12), ph = webHash(j, 13) * 6.28;
  return [lerp(b[0], tx, pull) + 1.2 * Math.sin(t * f1 + ph), lerp(b[1], tz, pull) + 1.0 * Math.cos(t * f2 + ph)];
}
function webCard(b) { for (const it of b ? b.cards : []) if (it.obj.type === 'passweb') return it; return null; }
function webPlayerPos(p, lt) {   // a rigged player bound to the pass web: where he is, and whether he's running
  const it = webCard(S.cur); if (!it) return null;
  const c = it.obj, ct = S.t - it.start, f = t => p.web != null ? webNode(c, p.web, t) : webRival(c, p.webRival, t);
  const g = t => p.web != null ? webPos(c, p.web, t) : webRival(c, p.webRival, t);
  const a = g(ct), b0 = g(ct - 0.12), sp = Math.hypot(a[0] - b0[0], a[1] - b0[1]) / 0.12;
  const tk = p.webRival != null ? webRivalTackle(c, p.webRival, ct) : null;
  return { x: a[0], z: a[1], walk: sp > 0.9 ? 1 : 0, heading: sp > 0.01 ? [(a[0] - b0[0]) / (sp * 0.12), (a[1] - b0[1]) / (sp * 0.12)] : [0, 1],
    tackle: tk ? { delay: lt - (ct - (tk.te - 0.45)), dir: (a[0] - webPos(c, passSeq(c)[tk.i], tk.te)[0]) > 0 ? 1 : -1 } : null };
}
function webTokenW(cam, x, z, r, fill, ring, alpha, label, hot) {   // a top-down player disc on the pitch (label = shirt number, hot = on the ball)
  const c0 = toCam(cam, [x, 0.03, z]); if (c0[2] < NEAR) return;
  const s = proj(c0), sx = proj(toCam(cam, [x + r, 0.03, z])), sz = proj(toCam(cam, [x, 0.03, z + r]));
  const rx = Math.max(3, Math.hypot(sx[0] - s[0], sx[1] - s[1])), ry = Math.max(2, Math.hypot(sz[0] - s[0], sz[1] - s[1]));
  ctx.save(); ctx.globalAlpha *= alpha == null ? 1 : alpha;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(s[0] + rx * 0.15, s[1] + ry * 0.3, rx, ry, 0, 0, 7); ctx.fill();
  ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(s[0], s[1], rx, ry, 0, 0, 7); ctx.fill();
  ctx.lineWidth = Math.max(2, rx * 0.22); ctx.strokeStyle = hot ? '#f1c453' : ring; ctx.stroke();
  if (label != null && rx > 9) { font(800, rx * 0.95, 'Inter'); ctx.fillStyle = ring; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(label), s[0], s[1] + rx * 0.05); }
  ctx.restore();
}
CARDS.passweb = function (c, ct, cx, cy) {
  if (c.board === 'chalk') { if (!c._under) CARDS.passweb.chalk(c, ct, cx, cy); return; }
  if (c._under) {
    if (!S.cam) return;
    const pd = c.pass || 0.34, { cur, k } = webBall(c, ct), trail = c.trail || 16, col = c.color || '#ffffff';
    const P = w => { const v = toCam(S.cam, [w[0], 0.05, w[1]]); return v[2] < NEAR ? null : proj(v); };
    if (c.play) {   // a TV analysis graphic: bent pass lines that draw behind the ball, the last few fading, an arrowhead on each, carries dotted
      const bb = webBall(c, ct), cf = c.carryFrac != null ? c.carryFrac : 0.45, tr = c.trail || 6, seq = passSeq(c);
      const curve = (W, u0, u1, n) => { const out = []; for (let s2 = 0; s2 <= n; s2++) { const g = webCurve(W, lerp(u0, u1, s2 / n)), q = P(g); if (q) out.push(q); } return out; };
      const stroke = (pts, w, al, dash) => { if (pts.length < 2) return; ctx.globalAlpha = al; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.beginPath(); ctx.moveTo(...pts[0]); for (const q of pts.slice(1)) ctx.lineTo(...q); ctx.stroke(); };
      const head = (pts, sz, al) => { if (pts.length < 2) return; const a1 = pts[pts.length - 2], a2 = pts[pts.length - 1], an = Math.atan2(a2[1] - a1[1], a2[0] - a1[0]);
        ctx.globalAlpha = al; ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(...a2); ctx.lineTo(a2[0] - sz * Math.cos(an - 0.5), a2[1] - sz * Math.sin(an - 0.5)); ctx.lineTo(a2[0] - sz * Math.cos(an + 0.5), a2[1] - sz * Math.sin(an + 0.5)); ctx.closePath(); ctx.fill(); };
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.shadowColor = col;
      for (let i = Math.max(0, bb.cur - tr); i < bb.cur; i++) {
        const W = webPass(c, i), f = 1 - (bb.cur - i - 1) / tr, pts = curve(W, 0, 1, 18);
        ctx.shadowBlur = 10 * f; stroke(pts, 2 + 5 * f, 0.15 + 0.6 * f, W.arc > 1 ? [14, 10] : null); head(pts, 10 + 8 * f, 0.15 + 0.6 * f);
        const d0 = P(W.b), nxt = webPass(c, i + 1), d1 = P(nxt.a);   // the carry that followed
        if (d0 && d1 && i + 1 < bb.cur) { ctx.shadowBlur = 0; stroke([d0, d1], 2 + 2 * f, 0.15 + 0.4 * f, [4, 8]); }
      }
      if (!bb.carry) { const W = webPass(c, bb.cur), pts = curve(W, 0, bb.k, 18); ctx.shadowBlur = 16; stroke(pts, 7, 0.9, W.arc > 1 ? [14, 10] : null); }
      ctx.restore();
      if (c.tokens) {
        const kit = c.kit || { shirt: '#f4f4f2', ring: '#132257' }, rk = c.rivalKit || { shirt: '#c4122e', ring: '#1b458f' };
        if (c.rivals) c.rivals.nodes.forEach((_, j) => { const q = webRival(c, j, ct); webTokenW(S.cam, q[0], q[1], 0.95, rk.shirt, rk.ring, 1, (c.rivals.numbers || [])[j]); });
        const recv = seq[bb.carry ? bb.cur : bb.cur + 1], rq = webPos(c, recv, ct), pk = bb.carry ? pr(ct / pd - bb.cur, 0, cf) : 0;
        if (bb.carry && pk < 1) { const s0 = toCam(S.cam, [rq[0], 0.03, rq[1]]); if (s0[2] > NEAR) { const sp0 = proj(s0), rr = FOC * (1.2 + 2.4 * pk) / s0[2];
          ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = 0.85 * (1 - pk); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(sp0[0], sp0[1], rr, rr * Math.abs(S.cam.f[1]), 0, 0, 7); ctx.stroke(); ctx.restore(); } }
        c.nodes.forEach((_, j) => { const q = webPos(c, j, ct); webTokenW(S.cam, q[0], q[1], 1.05, kit.shirt, kit.ring, 1, (c.numbers || [])[j], j === recv); });
      }
      const v = toCam(S.cam, bb.p); if (v[2] < NEAR) return;
      const sp = proj(v), r = Math.max(5, FOC * 0.16 / v[2]) * (c.tokens ? 1.5 : 1), g = toCam(S.cam, [bb.p[0], 0.02, bb.p[2]]);
      if (g[2] > NEAR) { const sg = proj(g); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(sg[0], sg[1], r, r * 0.4, 0, 0, 7); ctx.fill(); }
      drawBall(sp[0], sp[1], r);
      return;
    }
    ctx.save(); ctx.lineCap = 'round';
    for (let i = Math.max(0, cur - trail); i < cur; i++) {   // completed passes, older ones fading
      const W = webPass(c, i), a = P(W.a), b = P(W.b); if (!a || !b) continue;
      const f = 1 - (cur - i) / (trail + 1);
      ctx.strokeStyle = col; ctx.globalAlpha = 0.12 + 0.6 * f; ctx.lineWidth = 2 + 6 * f; ctx.shadowColor = col; ctx.shadowBlur = 16 * f;
      if (W.arc > 1) ctx.setLineDash([14, 12]); else ctx.setLineDash([]);   // lofted passes dashed, like a TV graphic
      ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
    }
    ctx.setLineDash([]);
    { const W = webPass(c, cur), a = P(W.a), bp = P([lerp(W.a[0], W.b[0], eOut(k)), lerp(W.a[1], W.b[1], eOut(k))]);   // the pass in flight draws itself
      if (a && bp) { ctx.globalAlpha = 0.85; ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...bp); ctx.stroke(); } }
    ctx.restore();
    if (c.tokens) {   // bird's-eye: player discs, rivals chasing, a pulse on whoever just received it
      const kit = c.kit || { shirt: '#f4f4f2', ring: '#132257' }, rk = c.rivalKit || { shirt: '#c4122e', ring: '#1b458f' };
      if (c.rivals) c.rivals.nodes.forEach((_, j) => { const p = webRival(c, j, ct); webTokenW(S.cam, p[0], p[1], 0.9, rk.shirt, rk.ring); });
      const seq = passSeq(c), rec = webNode(c, seq[cur], cur * pd), pk = pr(k, 0, 0.5);
      if (pk < 1) { const s0 = toCam(S.cam, [rec[0], 0.03, rec[1]]); if (s0[2] > NEAR) { const s = proj(s0), rr = FOC * (1 + 2.2 * pk) / s0[2];
        ctx.save(); ctx.strokeStyle = col; ctx.globalAlpha = 0.8 * (1 - pk); ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(s[0], s[1], rr, rr * Math.abs(S.cam.f[1]), 0, 0, 7); ctx.stroke(); ctx.restore(); } }
      c.nodes.forEach((_, j) => { const p = webNode(c, j, ct); webTokenW(S.cam, p[0], p[1], 1.0, kit.shirt, kit.ring); });
    }
    if (c.stopAt != null && ct >= c.stopAt) return;
    const bw = webBall(c, ct).p, v = toCam(S.cam, bw); if (v[2] < NEAR) return;
    const s = proj(v), r = Math.max(5, FOC * 0.16 / v[2]) * (c.tokens ? 1.6 : 1), g = toCam(S.cam, [bw[0], 0.02, bw[2]]);
    if (g[2] > NEAR) { const sg = proj(g); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(sg[0], sg[1], r, r * 0.4, 0, 0, 7); ctx.fill(); }
    drawBall(s[0], s[1], r);
    return;
  }
  if (c.counter === false) return;
  const k = ease(pr(ct, 0, c.dur || 4)), v = Math.round(lerp(c.from || 0, c.to, k)), fin = k >= 1;
  const pop = fin ? 1 + 0.12 * Math.max(0, 1 - (ct - (c.dur || 4)) / 0.3) : 1;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(pop, pop);
  // the box always wraps its label and the final number (user: the label ran outside the box)
  const lab = (c.label || 'Passes completed').toUpperCase();
  font(600, 26, 'Mono', '5px'); let lw = ctx.measureText(lab).width, ls = 26;
  if (lw > 900) { ls = 26 * 900 / lw; font(600, ls, 'Mono', '4px'); lw = ctx.measureText(lab).width; }
  font(800, 150, 'Inter', '-3px'); const nw = ctx.measureText(Number(c.to).toLocaleString('en-GB')).width;
  const bw = Math.max(560, lw + 90, nw + 120);
  ctx.fillStyle = 'rgba(10,12,18,0.82)'; rrect(-bw / 2, -120, bw, 236, 28); ctx.fill();
  ctx.strokeStyle = fin && c.gold !== false ? 'rgba(241,196,83,0.55)' : 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; rrect(-bw / 2, -120, bw, 236, 28); ctx.stroke();
  font(800, 150, 'Inter', '-3px'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  if (fin) { ctx.shadowColor = c.gold === false ? 'transparent' : '#f1c453'; ctx.shadowBlur = 30; }
  ctx.fillStyle = fin && c.gold !== false ? '#f1c453' : '#ffffff'; ctx.fillText(v.toLocaleString('en-GB'), 0, 50); ctx.shadowBlur = 0;
  font(600, ls, 'Mono', ls < 26 ? '4px' : '5px'); ctx.fillStyle = '#9aa3b2'; ctx.fillText(lab, 0, 90);
  ctx.restore();
};
CARDS.passweb.chalk = function (c, ct, cx, cy) {   // tactics chalkboard version
  const bw = c.w || 960, bh = c.h || 1180, A = c.area || [-34, 0, 34, 52.5], pad = 40, a = eOut(pr(ct, 0, 0.35));
  const toB = (x, z) => [-bw / 2 + pad + (x - A[0]) / (A[2] - A[0]) * (bw - 2 * pad), bh / 2 - pad - (z - A[1]) / (A[3] - A[1]) * (bh - 2 * pad)];
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy + (1 - a) * 60); ctx.rotate(c.tilt != null ? c.tilt : -0.015);
  ctx.fillStyle = '#5b3a1e'; rrect(-bw / 2 - 22, -bh / 2 - 22, bw + 44, bh + 44, 12); ctx.fill();
  const g = ctx.createRadialGradient(0, 0, 50, 0, 0, bh * 0.7); g.addColorStop(0, '#2c3a33'); g.addColorStop(1, '#18201c');
  ctx.fillStyle = g; ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
  ctx.save(); ctx.beginPath(); ctx.rect(-bw / 2, -bh / 2, bw, bh); ctx.clip();
  // camera on the board: slow push-in that leans towards the ball
  const zm = c.zoom || [1, 1.25], zk = lerp(zm[0], zm[1], pr(ct, 0, c.zoomDur || 6));
  let fx = 0, fy = 0;
  if (c.follow) { let sx = 0, sy = 0; for (let i = 0; i < 6; i++) { const p = webBall(c, ct - i * 0.15).p, q = toB(p[0], p[2]); sx += q[0]; sy += q[1]; } fx = sx / 6 * c.follow; fy = sy / 6 * c.follow; }
  ctx.scale(zk, zk); ctx.translate(-fx, -fy);
  const R = rng(3); ctx.fillStyle = 'rgba(255,255,255,0.035)';   // old chalk smudges
  for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.ellipse((R() - 0.5) * bw, (R() - 0.5) * bh, 60 + R() * 120, 20 + R() * 40, R() * 3, 0, 7); ctx.fill(); }
  const L = (x1, z1, x2, z2, s, w, col, k) => { const p = toB(x1, z1), q = toB(x2, z2); chalkLine(p[0], p[1], q[0], q[1], k == null ? 1 : k, s, w, col); };
  const dim = 'rgba(245,245,238,0.45)';   // the pitch markings
  L(A[0], A[3], A[2], A[3], 1, 6, dim); L(A[0], A[1], A[0], A[3], 2, 6, dim); L(A[2], A[1], A[2], A[3], 3, 6, dim);
  if (A[1] <= 0) L(A[0], 0, A[2], 0, 4, 6, dim);
  const bx = 20.16, bz = 52.5 - 16.5, sx = 9.16, sz = 52.5 - 5.5;
  L(-bx, 52.5, -bx, bz, 5, 6, dim); L(-bx, bz, bx, bz, 6, 6, dim); L(bx, bz, bx, 52.5, 7, 6, dim);
  L(-sx, 52.5, -sx, sz, 8, 5, dim); L(-sx, sz, sx, sz, 9, 5, dim); L(sx, sz, sx, 52.5, 10, 5, dim);
  { const c0 = toB(0, 0), rr = 9.15 / (A[2] - A[0]) * (bw - 2 * pad); ctx.save(); ctx.strokeStyle = dim; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(c0[0], c0[1], rr, Math.PI, 2 * Math.PI); ctx.stroke(); ctx.restore(); }
  // passes: completed ones stay (chalk), the one in flight scratches in behind the ball
  const pd = c.pass || 0.34, { cur, k } = webBall(c, ct), col = c.color || 'rgba(245,245,238,0.92)', trail = c.trail || 40;
  for (let i = Math.max(0, cur - trail); i < cur; i++) { const W = webPass(c, i); L(W.a[0], W.a[1], W.b[0], W.b[1], 50 + i, 5, col); }
  { const W = webPass(c, cur); L(W.a[0], W.a[1], W.b[0], W.b[1], 50 + cur, 7, col, eOut(k)); }
  // rivals (X) chasing, players (O)
  const rcol = (c.rivals && c.rivals.color) || '#ff8a96';
  if (c.rivals) c.rivals.nodes.forEach((_, j) => { const p = webRival(c, j, ct), q = toB(p[0], p[1]), s = 20;
    chalkLine(q[0] - s, q[1] - s, q[0] + s, q[1] + s, 1, 300 + j, 8, rcol); chalkLine(q[0] + s, q[1] - s, q[0] - s, q[1] + s, 1, 400 + j, 8, rcol); });
  const hcol = (c.kit && c.kit.chalk) || '#ffffff', seq = passSeq(c);
  c.nodes.forEach((_, j) => { const p = webNode(c, j, ct), q = toB(p[0], p[1]);
    ctx.save(); ctx.strokeStyle = hcol; ctx.lineWidth = 8; ctx.globalAlpha *= 0.92; ctx.beginPath(); ctx.arc(q[0], q[1], 24, 0, 7); ctx.stroke(); ctx.restore(); });
  const rec = webNode(c, seq[cur], cur * pd), pk = pr(k, 0, 0.45), rq = toB(rec[0], rec[1]);   // a chalk ring pulses on the receiver
  if (pk < 1) { ctx.save(); ctx.strokeStyle = '#f1c453'; ctx.globalAlpha *= 1 - pk; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(rq[0], rq[1], 24 + 30 * pk, 0, 7); ctx.stroke(); ctx.restore(); }
  const bp = webBall(c, ct).p, bq = toB(bp[0], bp[2]);
  ctx.fillStyle = '#f1c453'; ctx.beginPath(); ctx.arc(bq[0], bq[1] - bp[1] * 6, 11, 0, 7); ctx.fill();
  ctx.restore();
  if (c.note) { font(400, 46, 'Marker'); ctx.fillStyle = 'rgba(245,245,238,0.9)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.note, 0, -bh / 2 + 54); }
  ctx.restore();
};
CARDS.passweb.noSlide = true;
// A ball resting at a world point until 'until' seconds (e.g. waiting to be kicked).
CARDS.ball = function (c, ct) {
  if (!S.cam || (c.until != null && ct >= c.until)) return;
  const q = toCam(S.cam, c.point);
  if (q[2] < NEAR) return;
  const s = proj(q);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(s[0], s[1] + FOC * 0.1 / q[2], FOC * 0.14 / q[2], FOC * 0.04 / q[2], 0, 0, 7); ctx.fill();
  drawBall(s[0], s[1], Math.max(3, FOC * 0.11 / q[2]) * ballK());
};
CARDS.ball.noSlide = true;

// ---------- ideas from the reference creator (literal visual metaphors, rain-in counters, fly-through words) ----------
// A vehicle (bus, van) that drives onto the pitch and parks: "parks the bus", a sponsor's van, a money truck.
// from/to are pitch points [x, 0, z]; drawn side-on, depth-sorted with the players.
function vehicleWorld(c, ct) {
  const k = eOut(pr(ct, 0, c.dur || 1.6));
  return lerp3(c.from || c.to, c.to, k);
}
CARDS.vehicle = function (c, ct) {
  if (!S.cam) return;
  const p = vehicleWorld(c, ct), q = toCam(S.cam, p);
  if (q[2] < NEAR + 1) return;
  const s = proj(q), m = FOC / q[2];               // pixels per metre at that depth
  const a = proj(toCam(S.cam, c.from || c.to)), b = proj(toCam(S.cam, c.to));
  const dir = (b[0] - a[0]) >= 0 ? 1 : -1;         // which way it faces on screen
  const kind = c.kind || 'bus', L = (c.length || (kind === 'bus' ? 11 : 6.2)) * m, Hh = (kind === 'bus' ? 3.1 : 2.5) * m;
  const dur = c.dur || 1.6, moving = ct < dur, speed = moving ? 1 - pr(ct, 0, dur) : 0;
  const brake = ct > dur ? Math.exp(-(ct - dur) * 6) * Math.sin((ct - dur) * 18) * 0.035 : 0;
  const col = c.color || '#1d2440', stripe = c.stripe || '#f1c453';
  ctx.save();
  ctx.translate(s[0], s[1]);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 0, L * 0.55, m * 0.5, 0, 0, 7); ctx.fill();
  // speed lines behind it while it moves
  if (speed > 0.05) {
    ctx.strokeStyle = `rgba(255,255,255,${0.5 * speed})`; ctx.lineCap = 'round';
    const R = rng(5);
    for (let i = 0; i < 9; i++) {
      const yy = -Hh * (0.1 + R() * 0.85), len = L * (0.4 + R() * 0.8) * speed, x0 = -dir * (L * 0.55 + R() * L * 0.2);
      ctx.lineWidth = Math.max(2, m * 0.08); ctx.beginPath(); ctx.moveTo(x0, yy); ctx.lineTo(x0 - dir * len, yy); ctx.stroke();
    }
  }
  ctx.rotate(dir * brake + Math.sin(ct * 30) * 0.004 * speed);
  ctx.scale(dir, 1);
  const bounce = moving ? Math.sin(ct * 22) * m * 0.03 : 0;
  ctx.translate(0, bounce);
  // body
  const x0 = -L / 2, wr = m * 0.5;
  ctx.fillStyle = col; rrect(x0, -Hh - wr * 0.6, L, Hh, m * 0.35); ctx.fill();
  ctx.fillStyle = shade(col, -0.35); ctx.fillRect(x0, -wr * 0.6 - m * 0.35, L, m * 0.35);
  ctx.fillStyle = stripe; ctx.fillRect(x0, -Hh * 0.38 - wr * 0.6, L, m * 0.16);
  // windows
  const winY = -Hh - wr * 0.6 + m * 0.3, winH = Hh * (kind === 'bus' ? 0.36 : 0.32);
  if (kind === 'bus') {
    const n = 6, ww = (L - m * 1.4) / n;
    for (let i = 0; i < n; i++) { ctx.fillStyle = 'rgba(140,170,210,0.55)'; rrect(x0 + m * 0.4 + i * ww, winY, ww - m * 0.18, winH, m * 0.12); ctx.fill(); }
    ctx.fillStyle = 'rgba(190,215,240,0.75)'; rrect(L / 2 - m * 0.95, winY, m * 0.75, winH * 1.5, m * 0.15); ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(190,215,240,0.75)'; rrect(L / 2 - m * 1.4, winY, m * 1.1, winH, m * 0.2); ctx.fill();
  }
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(L / 2 - m * 0.12, -wr * 0.6 - m * 0.75, m * 0.14, 0, 7); ctx.fill();
  // side label
  if (c.label) {
    ctx.save(); ctx.scale(dir, 1);
    font(800, Math.max(8, m * (kind === 'bus' ? 0.55 : 0.6)), 'Inter', `${m * 0.04}px`);
    ctx.fillStyle = c.labelColor || '#ffffff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const ly = kind === 'bus' ? -Hh * 0.62 - wr * 0.6 : -Hh * 0.5 - wr * 0.6, lx = dir * (kind === 'bus' ? 0 : -m * 0.8);
    ctx.fillText(c.label, lx, ly + (kind === 'bus' ? m * 0.55 : 0));
    ctx.restore();
  }
  // wheels, spinning while it moves
  const spin = ct < dur ? (c.from ? Math.hypot(...sub(p, c.from)) : 0) / 0.5 : (c.from ? Math.hypot(...sub(c.to, c.from)) / 0.5 : 0);
  for (const wx of [x0 + L * 0.2, x0 + L * 0.8]) {
    ctx.fillStyle = '#111318'; ctx.beginPath(); ctx.arc(wx, -wr * 0.6 + bounce * -1, wr, 0, 7); ctx.fill();
    ctx.fillStyle = '#9aa1ad'; ctx.beginPath(); ctx.arc(wx, -wr * 0.6, wr * 0.45, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = Math.max(1, wr * 0.12);
    for (let j = 0; j < 3; j++) { const an = spin + j * 2.094; ctx.beginPath(); ctx.moveTo(wx, -wr * 0.6); ctx.lineTo(wx + Math.cos(an) * wr * 0.45, -wr * 0.6 + Math.sin(an) * wr * 0.45); ctx.stroke(); }
  }
  ctx.restore();
};
CARDS.vehicle.noSlide = true;

// Icons rain down into a grid while a counter below counts them (the reference's "0 → 37 → 73 → 113 goals").
// groups: [{n, color, t|at, dur}], empty: unfilled slots (outlined, pulse at emptyT/emptyAt), icon: ball|doc|dot, counter label.
function rainLayout(c) {
  const n = c.groups.reduce((s, g) => s + g.n, 0) + (c.empty || 0), cols = c.cols || 12, cell = c.cell || 62;
  return { n, cols, cell, rows: Math.ceil(n / cols) };
}
function rainIcon(kind, x, y, r, col) {
  if (kind === 'ball') { drawBall(x, y, r); if (col && col !== S.accent) { ctx.save(); ctx.globalAlpha *= 0.55; ctx.fillStyle = col; ctx.globalCompositeOperation = 'multiply'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.restore(); } return; }   // a group colour tints the ball
  if (kind === 'doc') {
    ctx.fillStyle = col; rrect(x - r * 0.78, y - r, r * 1.56, r * 2, r * 0.18); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    for (let i = 0; i < 3; i++) ctx.fillRect(x - r * 0.5, y - r * 0.5 + i * r * 0.42, r * (i === 2 ? 0.6 : 1.0), r * 0.14);
    return;
  }
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, 7); ctx.fill();
}
CARDS.rain = function (c, ct, cx, cy) {
  const { cols, cell, rows } = rainLayout(c), gw = cols * cell, top = cy - rows * cell / 2, r = cell * 0.36;
  const slot = i => [cx - gw / 2 + (i % cols + 0.5) * cell, top + (Math.floor(i / cols) + 0.5) * cell];
  let idx = 0, landed = 0;
  const R = rng(c.seed || 9);
  // empty slots first (outlines), so filled icons sit on top
  const total = c.groups.reduce((s, g) => s + g.n, 0);
  for (let i = 0; i < total + (c.empty || 0); i++) {
    const [x, y] = slot(i);
    ctx.strokeStyle = 'rgba(255,255,255,0.13)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  }
  for (const g of c.groups) {
    const t0 = g.t || 0, d = g.dur || 1.6;
    for (let j = 0; j < g.n; j++, idx++) {
      const land = t0 + (g.n > 1 ? j / (g.n - 1) : 0) * d + 0.45, f = pr(ct, land - 0.45, 0.45);
      R(); const sx = (R() - 0.5) * 600;
      if (f <= 0) continue;
      const [x, y] = slot(idx);
      if (f >= 1) landed++;
      const yy = f < 1 ? lerp(top - 900 - R() * 200, y, f * f) : y - Math.max(0, Math.sin(Math.min(1, (ct - land) / 0.25) * Math.PI)) * cell * 0.15;
      const xx = f < 1 ? lerp(x + sx, x, f) : x;
      ctx.globalAlpha = Math.min(1, f * 3);
      rainIcon(c.icon || 'dot', xx, yy, r, g.color || S.accent);
      ctx.globalAlpha = 1;
    }
  }
  if (c.empty) {
    const pk = c.emptyT != null ? pr(ct, c.emptyT, 0.4) : 0;
    for (let i = total; i < total + c.empty; i++) {
      const [x, y] = slot(i);
      if (pk > 0) {
        ctx.strokeStyle = c.emptyColor || '#ffffff'; ctx.lineWidth = 4;
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(ct * 8);
        ctx.beginPath(); ctx.arc(x, y, r * (1 + 0.4 * eBack(pk)), 0, 7); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
    if (pk > 0 && c.emptyLabel) {
      const [x, y] = slot(total + c.empty - 1);
      ctx.globalAlpha = pk; font(700, 26, 'Mono', '3px'); ctx.fillStyle = c.emptyColor || '#ffffff'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(c.emptyLabel.toUpperCase(), x - r * 1.8, y + cell); ctx.globalAlpha = 1;
    }
  }
  // counter
  const by = top + rows * cell + (c.counterGap || 130);
  font(800, c.counterSize || 120, 'Inter', '-3px'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f4f2ec'; ctx.fillText(String(landed) + (c.suffix || ''), cx, by);
  if (c.label) { font(600, 24, 'Mono', '6px'); ctx.fillStyle = '#9aa1ad'; ctx.fillText(c.label.toUpperCase(), cx, by + 48); }
};
CARDS.rain.noSlide = true;

// A giant word whips across the screen (with a motion trail and a flash), then settles as a label or flies past the camera.
// mode: "sweep" (default; settle: true keeps it at the end size) or "through" (zooms toward the camera and out: a transition).
CARDS.flytext = function (c, ct, cx, cy) {
  const d = c.dur || 0.7, size = c.size || 300, col = c.color || '#ffffff';
  font(900, size, 'Inter', '-4px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText(c.text).width;
  const draw = (x, sc, a, blur) => {
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, cy); ctx.scale(sc, sc);
    if (c.outline !== false) { ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(8,10,15,0.85)'; ctx.lineJoin = 'round'; ctx.strokeText(c.text, 0, 0); }
    ctx.shadowColor = rgba(col, 0.6); ctx.shadowBlur = blur; ctx.fillStyle = col; ctx.fillText(c.text, 0, 0);
    ctx.restore();
  };
  if (c.mode === 'through') {
    const k = pr(ct, 0, d); if (k <= 0 || k >= 1) return;
    const sc = 0.3 * Math.pow(30, k * k);
    draw(cx, sc, 1 - pr(k, 0.6, 0.4), 20);
    return;
  }
  const end = c.endScale != null ? c.endScale : 0.38, dir = c.dir || -1;
  const k = pr(ct, 0, d), e = eOut(k);
  const x0 = cx - dir * (W / 2 + tw / 2 + 40), x1 = c.settle === false ? cx + dir * (W / 2 + tw / 2 + 40) : cx;
  const x = lerp(x0, x1, c.settle === false ? k : e), sc = c.settle === false ? 1 : lerp(1, end, ease(pr(ct, d * 0.35, d * 0.65)));
  if (k < 1) for (let g = 4; g >= 1; g--) draw(x - dir * g * 70 * (1 - e), sc, 0.12 * (5 - g), 0);
  if (c.settle === false && k >= 1) return;
  draw(x, sc, 1, k < 1 ? 40 : 18);
  const fk = pr(ct, d, 0.45);
  if (c.settle !== false && fk > 0 && fk < 1) {   // sparkle burst as it lands
    const R = rng(21); ctx.fillStyle = `rgba(255,255,255,${1 - fk})`;
    for (let i = 0; i < 40; i++) { const an = R() * 6.28, rr = (60 + R() * 260) * eOut(fk) * end * 2; ctx.fillRect(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * 0.5, 4, 4); }
  }
};
CARDS.flytext.noSlide = true;

// ---------- ideas from statbolthq (Reference 6) ----------
// Word-by-word captions: each word appears as it is spoken, the current phrase only; key words get a selection box.
// Words and times come from cues.py (spec.captionWords), so they follow the real voice.
function drawCaptions(t) {
  const W0 = S.spec.captionWords || [];
  let cur = -1;
  for (let i = 0; i < W0.length; i++) if (W0[i].t <= t) cur = i;
  if (cur < 0 && W0.length) { const g0 = W0[0].g; cur = W0.filter(w => w.g === g0).length - 1; t = W0[cur].t + 1; }   // frame 1 (thumbnail): the opening phrase, whole
  if (cur < 0) return;
  const g = W0[cur].g, words = W0.filter((w, i) => w.g === g && i <= cur);
  const last = W0.filter(w => w.g === g).slice(-1)[0], nextG = W0.find(w => w.g > g);
  const fade = nextG ? 1 : 1 - pr(t, last.t + 1.6, 0.3);   // the final phrase fades after its last word
  if (fade <= 0) return;
  const size = S.spec.captionSize || 80, lh = size * 1.18, maxW = 940;
  font(800, size, 'Inter', '-1.5px');
  const sp = ctx.measureText(' ').width, lines = [[]];
  let x = 0;
  for (const w of words) {
    const ww = ctx.measureText(w.w).width;
    if (x > 0 && x + sp + ww > maxW) { lines.push([]); x = 0; }
    else if (x > 0) x += sp;
    lines[lines.length - 1].push({ ...w, x, ww });
    x += ww;
  }
  const y0 = S.spec.captionY || 440;
  ctx.save(); ctx.globalAlpha = fade; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  lines.forEach((line, li) => {
    const lw = line.length ? line[line.length - 1].x + line[line.length - 1].ww : 0, ox = W / 2 - lw / 2, y = y0 + li * lh;
    for (const w of line) {
      const age = t - w.t, isCur = w === line[line.length - 1] && li === lines.length - 1;
      const pop = eBack(Math.min(1, age / 0.16));
      ctx.save(); ctx.translate(ox + w.x + w.ww / 2, y - size * 0.35); ctx.scale(0.9 + 0.1 * pop, 0.9 + 0.1 * pop); ctx.translate(-(ox + w.x + w.ww / 2), -(y - size * 0.35));
      if (w.key) {   // selection box with two handles, like a design tool
        const core = w.w.replace(/[,.;:?!]+$/, ''), cw = ctx.measureText(core).width;
        const k = eOut(Math.min(1, age / 0.2)), pad = 10, bx = ox + w.x - pad, by = y - size * 0.86, bw = cw + pad * 2, bh = size * 1.08;
        ctx.strokeStyle = S.spec.captionBox || '#4fb3ff'; ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, bw * k, bh);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath(); ctx.arc(bx, by, 7, 0, 7); ctx.fill();
        if (k > 0.9) { ctx.beginPath(); ctx.arc(bx + bw, by + bh, 7, 0, 7); ctx.fill(); }
      }
      ctx.fillStyle = w.key || isCur ? '#ffffff' : '#7d838e';
      font(w.key || isCur ? 800 : 600, size, 'Inter', '-1.5px');
      ctx.fillText(w.w, ox + w.x, y);
      ctx.restore();
    }
  });
  ctx.restore();
}

// Whiteboard tactics board, "drawn from match reports": numbered discs, marker names, and the ball travelling
// along hand-drawn pass lines. The view can zoom and follow the move (cam keyframes).
// Board spots you can aim at by name, so shots always end in the goal (user: "the shot lines aren't even in the goal"):
// "goal", "goal-left", "goal-right" (inside the posts, on the line), "spot" (penalty spot).
function tacSpot(name, bw, bh) {
  const m = 34, PW = bw - 2 * m, PH = bh - 2 * m, gy = (m - 4) / bh, half = PW * 0.045 / bw;
  return { goal: [0.5, gy], 'goal-left': [0.5 - half, gy], 'goal-right': [0.5 + half, gy], spot: [0.5, (m + PH * 0.135) / bh] }[name];
}
function tacXY(c, p, bw, bh) {
  if (typeof p === 'string') p = tacSpot(p, bw, bh) || [0.5, 0.03];
  const v = typeof p === 'number' ? [c.players[p].x + 0.035, c.players[p].y + 0.025] : p;
  return [(v[0] - 0.5) * bw, (v[1] - 0.5) * bh];
}
CARDS.tactic = function (c, ct, cx, cy) {
  const bw = c.w || 980, bh = c.h || 1180, home = c.home || '#d0263a', away = c.away || '#e9dcb4';
  const dark = c.theme === 'dark', ink = dark ? '#ecebe6' : '#17181c', a = eOut(pr(ct, 0, 0.5));
  // camera on the board: keyframes {t, s, x, y} in board fractions
  const cam = c.cam || [];
  let fs = 1, fx = 0.5, fy = 0.5;
  if (cam.length) {   // each keyframe starts its move when its word is said, and takes about a second
    let i = -1; while (i < cam.length - 1 && ct >= (cam[i + 1].t || 0)) i++;
    if (i >= 0) {
      const A = i > 0 ? cam[i - 1] : { s: 1, x: 0.5, y: 0.5 }, B = cam[i], k = ease(pr(ct, B.t || 0, B.dur || 1.0));
      fs = lerp(A.s ?? 1, B.s ?? 1, k); fx = lerp(A.x ?? 0.5, B.x ?? 0.5, k); fy = lerp(A.y ?? 0.5, B.y ?? 0.5, k);
    }
  }
  ctx.save();
  ctx.beginPath(); ctx.rect(0, c.clipTop != null ? c.clipTop : 520, W, H); ctx.clip();   // zooming never covers the captions
  ctx.globalAlpha *= a;
  ctx.translate(cx, cy + (1 - a) * 80);
  fs *= 1 + (c.drift != null ? c.drift : 0.03) * ct;   // slow push-in so the board is never static
  ctx.scale(fs, fs);
  ctx.translate(-(fx - 0.5) * bw, -(fy - 0.5) * bh);
  ctx.rotate(c.tilt != null ? c.tilt : -0.012);
  // paper
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20;
  ctx.fillStyle = dark ? '#0f1214' : '#eceef0'; ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
  ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  const R = rng(4);
  if (!dark) for (let i = 0; i < 500; i++) { ctx.fillStyle = `rgba(120,130,140,${R() * 0.07})`; ctx.fillRect(-bw / 2 + R() * bw, -bh / 2 + R() * bh, 3, 3); }
  // half pitch, goal at the top
  ctx.strokeStyle = dark ? 'rgba(205,215,180,0.32)' : 'rgba(40,44,52,0.38)'; ctx.lineWidth = 3;
  const m = 34, L = -bw / 2 + m, T = -bh / 2 + m, PW = bw - 2 * m, PH = bh - 2 * m;
  if (dark) { const pg = ctx.createLinearGradient(0, T, 0, T + PH); pg.addColorStop(0, 'rgba(88,104,52,0.30)'); pg.addColorStop(1, 'rgba(40,52,30,0.10)'); ctx.fillStyle = pg; ctx.fillRect(L, T, PW, PH); }
  ctx.strokeRect(L, T, PW, PH);
  ctx.strokeRect(L + PW * 0.2, T, PW * 0.6, PH * 0.2);
  ctx.strokeRect(L + PW * 0.37, T, PW * 0.26, PH * 0.07);
  ctx.strokeRect(L + PW * 0.44, T - 14, PW * 0.12, 14);
  ctx.beginPath(); ctx.arc(L + PW / 2, T + PH * 0.2, PW * 0.12, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  ctx.save(); ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.arc(L + PW / 2, T + PH * 0.135, 5, 0, 7); ctx.fill(); ctx.restore();   // penalty spot
  ctx.beginPath(); ctx.arc(L + PW / 2, T + PH, PW * 0.17, Math.PI, 2 * Math.PI); ctx.stroke();
  if (c.note !== false && !(dark && c.note == null)) { font(400, 22, 'Marker'); ctx.fillStyle = ink; ctx.textAlign = 'right'; ctx.fillText((c.note || 'Drawn from match reports').toUpperCase(), bw / 2 - 40, -bh / 2 + 26); }
  // pass lines drawn so far, X where each pass starts
  const moves = c.moves || [];
  let ball = tacXY(c, c.ball != null ? c.ball : (moves[0] ? moves[0].from : 0), bw, bh), moving = false;
  ctx.strokeStyle = ink; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const involved = new Map();
  for (const mv of moves) {
    const k = pr(ct, mv.t || 0, mv.dur || 0.7);
    if (k <= 0) continue;
    const p0 = tacXY(c, mv.from, bw, bh), p1 = tacXY(c, mv.to, bw, bh), e = mv.kind === 'shot' ? k : ease(k);
    const mid = mv.curve ? [(p0[0] + p1[0]) / 2 + mv.curve * (p1[1] - p0[1]), (p0[1] + p1[1]) / 2 - mv.curve * (p1[0] - p0[0])] : null;
    const at = u => mid ? [(1 - u) ** 2 * p0[0] + 2 * (1 - u) * u * mid[0] + u * u * p1[0], (1 - u) ** 2 * p0[1] + 2 * (1 - u) * u * mid[1] + u * u * p1[1]] : [lerp(p0[0], p1[0], u), lerp(p0[1], p1[1], u)];
    const shotDash = dark && mv.kind === 'shot';
    ctx.save(); ctx.strokeStyle = mv.color || (shotDash ? '#ff4d5e' : ink);
    ctx.setLineDash(mv.kind === 'run' ? [14, 14] : shotDash ? [10, 10] : []);
    ctx.beginPath(); ctx.moveTo(...p0);
    for (let s = 1; s <= 24; s++) ctx.lineTo(...at(e * s / 24));
    ctx.stroke(); ctx.setLineDash([]);
    if (shotDash && k >= 1) { const q = at(0.97), ang = Math.atan2(p1[1] - q[1], p1[0] - q[0]); ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p1[0] - 20 * Math.cos(ang - 0.45), p1[1] - 20 * Math.sin(ang - 0.45)); ctx.lineTo(p1[0] - 20 * Math.cos(ang + 0.45), p1[1] - 20 * Math.sin(ang + 0.45)); ctx.fill(); }
    ctx.restore();
    if (mv.kind !== 'run' && !(dark && mv.kind === 'shot')) {
      const r = 11; ctx.beginPath(); ctx.moveTo(p0[0] - r, p0[1] - r); ctx.lineTo(p0[0] + r, p0[1] + r); ctx.moveTo(p0[0] + r, p0[1] - r); ctx.lineTo(p0[0] - r, p0[1] + r); ctx.stroke();
      ball = at(e); moving = k < 1;
    } else if (mv.kind === 'shot' && mv.ball !== false) { ball = at(e); moving = k < 1; }
    if (typeof mv.from === 'number') involved.set(mv.from, mv.t || 0);
    if (typeof mv.to === 'number') involved.set(mv.to, Math.min(involved.get(mv.to) ?? 1e9, (mv.t || 0) + (mv.dur || 0.7) * 0.8));
  }
  // players
  for (const [i, p] of c.players.entries()) {
    const x = (p.x - 0.5) * bw + Math.sin(ct * 1.3 + i * 1.7) * 4, y = (p.y - 0.5) * bh + Math.cos(ct * 1.1 + i * 2.3) * 4, r = c.r || 34;   // players shuffle slightly
    const pk = eBack(pr(ct, (p.t || 0) + 0.1 + i * 0.02, 0.3));
    if (pk <= 0) continue;
    ctx.save(); ctx.translate(x, y); ctx.scale(pk, pk);
    const col = p.team === 'away' ? away : home;
    ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(2, 5, r, 0, 7); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.strokeStyle = p.team === 'away' ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r - 5, 0, 7); ctx.stroke();
    if (p.ring) { ctx.strokeStyle = p.ring; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, r + 9 + 3 * Math.sin(ct * 6), 0, 7); ctx.stroke(); }
    font(800, r * 0.78, 'Inter'); ctx.fillStyle = p.team === 'away' ? (c.awayText || '#3b3424') : '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(p.n), 0, 2);
    ctx.restore();
    const nt = p.nameT != null ? p.nameT : involved.get(i);
    if (p.name && nt != null && ct >= nt) {
      const nk = Math.min(1, (ct - nt) / 0.35), txt = p.name.toUpperCase();
      if (dark) font(800, 24, 'Inter', '2px'); else font(400, 30, 'Marker'); ctx.fillStyle = ink; ctx.textBaseline = 'middle';
      const left = p.label === 'left'; ctx.textAlign = left ? 'right' : 'left';
      ctx.save(); ctx.beginPath();
      const tw = ctx.measureText(txt).width;
      ctx.rect(left ? x - r - 12 - tw * nk : x + r + 10, y - 30, tw * nk + 4, 60); ctx.clip();
      ctx.fillText(txt, left ? x - r - 10 : x + r + 10, y + 1);
      ctx.restore();
    }
  }
  // event tags that pop on the board ("HANDBALL", "17' PEN"): {t, x, y, text, color}
  for (const tg of c.tags || []) {
    const tk = eBack(pr(ct, tg.t || 0, 0.3)); if (tk <= 0) continue;
    const [x, y] = [(tg.x - 0.5) * bw, (tg.y - 0.5) * bh];
    font(800, 24, 'Inter', '3px'); const tw = ctx.measureText(tg.text.toUpperCase()).width + 34;
    ctx.save(); ctx.translate(x, y); ctx.scale(tk, tk); ctx.rotate(-0.04);
    ctx.fillStyle = tg.color || '#d6283b'; rrect(-tw / 2, -22, tw, 44, 10); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tg.text.toUpperCase(), 0, 1); ctx.restore();
  }
  // ball
  const br = 15 + (moving ? 3 : 0);
  if (c.showBall !== false) drawBall(ball[0], ball[1], br);
  ctx.restore();
};
CARDS.tactic.noSlide = true;

// xG spheres: one glossy sphere per team, its size growing with the expected-goals value while the number counts up above it.
// items: [{label, value, from, color, t}], max (value of the biggest sphere), title, dur, gap.
CARDS.xg = function (c, ct, cx, cy) {
  const items = c.items, max = c.max || Math.max(...items.map(it => it.value)), gap = c.gap || 440;
  items.forEach((it, i) => {
    const t0 = it.t || 0, k = ease(pr(ct, t0, c.dur || 1.4)), a = pr(ct, t0, 0.25);
    if (a <= 0) return;
    const v = lerp(it.from != null ? it.from : 0, it.value, k), x = cx + (i - (items.length - 1) / 2) * gap;
    const r = 34 + 150 * Math.sqrt(Math.max(0, v) / max), col = it.color || '#d6283b';
    ctx.save(); ctx.globalAlpha *= a;
    // floor ring + shadow
    // floor: a thin coloured ring, then a soft contact shadow right under the ball (user: the old shading looked like a second ball)
    ctx.strokeStyle = col; ctx.globalAlpha *= 0.7; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(x, cy, r * 1.3, r * 0.2, 0, 0, 7); ctx.stroke(); ctx.globalAlpha /= 0.7;
    const sh = ctx.createRadialGradient(x, cy, 0, x, cy, r * 1.0); sh.addColorStop(0, 'rgba(0,0,0,0.6)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save(); ctx.translate(x, cy); ctx.scale(1, 0.18); ctx.translate(-x, -cy); ctx.fillStyle = sh; ctx.beginPath(); ctx.arc(x, cy, r * 1.0, 0, 7); ctx.fill(); ctx.restore();
    // the sphere: one light from the top left, shading falling away to the bottom right, a faint bounce light on the lower rim
    const bx = x, by = cy - r;
    const g = ctx.createRadialGradient(bx - r * 0.4, by - r * 0.45, r * 0.05, bx - r * 0.1, by - r * 0.1, r * 1.15);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.1, shade(col, 0.35)); g.addColorStop(0.45, col); g.addColorStop(0.85, shade(col, -0.45)); g.addColorStop(1, shade(col, -0.7));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill();
    const rim = ctx.createRadialGradient(bx, by + r * 0.95, 0, bx, by + r * 0.95, r * 0.7); rim.addColorStop(0, 'rgba(255,255,255,0.12)'); rim.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save(); ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.clip(); ctx.fillStyle = rim; ctx.fillRect(bx - r, by, 2 * r, r); ctx.restore();
    // number + label above
    const ny = cy - 2 * r - 46;
    if (c.pills) {   // number and label on one dark pill, for busy backgrounds
      font(700, 30, 'Inter'); const lt = it.label || '', pw = Math.max(200, ctx.measureText(lt).width + 56); ctx.fillStyle = 'rgba(8,11,20,.88)'; rrect(x - pw / 2, ny - 92, pw, 150, 30); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#e6e9ef'; ctx.fillText(lt, x, ny + 34); font(900, 92, 'Inter', '-2px'); ctx.fillStyle = it.textColor || '#fff'; ctx.fillText(v.toFixed(c.decimals ?? 2), x, ny - 8); ctx.restore(); return; }
    font(700, 76, 'Mono'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = it.textColor || (i ? '#f1c453' : '#ffffff');
    ctx.fillText(v.toFixed(c.decimals ?? 2), x, ny);
    font(600, 22, 'Mono', '4px'); ctx.fillStyle = '#9aa3b2'; ctx.fillText((it.label || '').toUpperCase(), x, ny + 34);
    if (it.badge) drawBadge(x, ny - 100, 56, it.badge);
    ctx.restore();
  });
  if (c.title) { font(600, 26, 'Mono', '6px'); ctx.fillStyle = '#c9ced8'; ctx.textAlign = 'center'; ctx.fillText(c.title.toUpperCase(), cx, cy + 90); }
};
CARDS.xg.noSlide = true;

// Before / after swing: each row shows a stat from the first half crossing over to the second (numbers count, an arrow draws).
// rows: [{label, from, to, t, toT|toAt (the second number lands then), decimals, good}], title, leftHead / rightHead (column heads, default "1st half" / "2nd half"; e.g. "so far" / "needed").
CARDS.swing = function (c, ct, cx, cy) {
  ctx.save(); const fz = 1 + 0.02 * ct; ctx.translate(cx, cy + Math.sin(ct * 1.2) * 6); ctx.scale(fz, fz); ctx.translate(-cx, -cy);   // gentle float + push
  const rows = c.rows, rh = c.rowH || 170, w = c.w || 900, top = cy - rows.length * rh / 2;
  if (c.title) {   // the title sits clear of the column-head pills (it used to touch them) and shrinks to the card's width
    const t = c.title.toUpperCase(); let z = 24, ls = 6; font(600, z, 'Mono', ls + 'px');
    while (ctx.measureText(t).width > w - 40 && z > 14) { z -= 1; ls = Math.max(2, ls - 0.6); font(600, z, 'Mono', ls + 'px'); }
    ctx.fillStyle = '#9aa3b2'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(t, cx, top - 42); }
  font(800, 26, 'Mono', '5px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';   // column heads on dark pills (they were too faint to read over a bright pitch)
  [[c.leftHead || '1ST HALF', -1], [c.rightHead || '2ND HALF', 1]].forEach(([h, sd]) => {
    const tx = String(h).toUpperCase(), hw = ctx.measureText(tx).width + 34, hx = cx + sd * w * 0.28;
    ctx.fillStyle = 'rgba(12,14,20,0.82)'; rrect(hx - hw / 2, top - 12, hw, 40, 20); ctx.fill();
    ctx.fillStyle = '#d7dde6'; ctx.fillText(tx, hx, top + 8); });
  ctx.textBaseline = 'alphabetic';
  rows.forEach((r, i) => {
    const t0 = r.t != null ? r.t : 0.2 + i * 0.6, a = eOut(pr(ct, t0, 0.35)), k = r.toT != null ? ease(pr(ct, r.toT - 0.9, 0.9)) : ease(pr(ct, t0 + 0.35, 1.0));   // toT: the count lands on that moment
    if (a <= 0) return;
    const y = top + 30 + i * rh + rh / 2, d = r.decimals || 0, good = r.good !== false;
    ctx.save(); ctx.globalAlpha *= a; ctx.translate((1 - a) * 80, 0);
    ctx.fillStyle = 'rgba(12,14,20,0.82)'; rrect(cx - w / 2, y - rh / 2 + 10, w, rh - 20, 22); ctx.fill();
    font(700, 26, 'Inter', '1px'); ctx.fillStyle = '#c9ced8'; ctx.textAlign = 'center'; ctx.fillText(r.label, cx, y - rh / 2 + 44);
    font(800, 84, 'Inter', '-2px'); ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#8a92a0'; ctx.fillText(Number(r.from).toFixed(d), cx - w * 0.28, y + 48);
    const v = lerp(r.from, r.to, k); ctx.fillStyle = k >= 1 ? (good ? '#3fe08a' : '#ff4d5e') : '#ffffff';
    if (k >= 1) { ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 18 + 12 * Math.sin(ct * 4 + i); }
    ctx.fillText(r.toT != null && ct < r.toT - 0.9 ? '?' : v.toFixed(d), cx + w * 0.28, y + 48); ctx.shadowBlur = 0;   // with toT the target stays a '?' until it starts counting
    const x0 = cx - w * 0.1, x1 = lerp(x0, cx + w * 0.1, k);   // the arrow draws across
    ctx.strokeStyle = '#f1c453'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y + 20); ctx.lineTo(x1, y + 20); ctx.stroke();
    if (k > 0.05) { ctx.fillStyle = '#f1c453'; ctx.beginPath(); ctx.moveTo(x1 + 14, y + 20); ctx.lineTo(x1 - 6, y + 6); ctx.lineTo(x1 - 6, y + 34); ctx.fill(); }
    ctx.restore();
  });
  ctx.restore();
};
CARDS.swing.noSlide = true;

// Drawn player card (idea backlog): a trading-card frame with the player drawn from the chest up and a tag strip ("MALEN · 17' PEN").
// player: {name, num, kit, skin, hair}, tag, side: right|left, color (frame), tilt.
CARDS.pcard = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.5)), side = c.side === 'left' ? -1 : 1, w = c.w || 420, h = c.h || 560;
  if (k <= 0) return;
  const fl = 1 + Math.min(0.06, 0.012 * ct);   // a slow push-in so a held card never sits still
  ctx.save(); ctx.translate(cx + side * (1 - k) * 700, cy + Math.sin(ct * 1.6 + side) * 6); ctx.rotate((c.tilt != null ? c.tilt : 0.05) * side * (1.4 - 0.4 * k) + Math.sin(ct * 1.1) * 0.01); ctx.scale(fl, fl);
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
  ctx.fillStyle = c.color || '#f1c453'; rrect(-w / 2 - 10, -h / 2 - 10, w + 20, h + 20, 22); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#2a2f3a'); g.addColorStop(1, '#0d0f14');
  ctx.fillStyle = g; rrect(-w / 2, -h / 2, w, h, 16); ctx.fill();
  ctx.save(); rrect(-w / 2, -h / 2, w, h, 16); ctx.clip();
  const p = Object.assign({ front: true, chest: true }, c.player);
  drawPlayer(0, h * 0.95, h * 1.25, p, ct, 0, 1);
  const sh = ctx.createLinearGradient(0, h * 0.1, 0, h / 2); sh.addColorStop(0, 'rgba(13,15,20,0)'); sh.addColorStop(1, 'rgba(13,15,20,0.9)'); ctx.fillStyle = sh; ctx.fillRect(-w / 2, 0, w, h / 2);
  ctx.restore();
  if (c.tag) { font(800, 26, 'Inter', '3px'); const tw = ctx.measureText(c.tag.toUpperCase()).width + 30;
    ctx.fillStyle = c.tagColor || '#f1c453'; rrect(-w / 2 + 18, -h / 2 + 18, tw, 46, 8); ctx.fill();
    ctx.fillStyle = '#111'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(c.tag.toUpperCase(), -w / 2 + 33, -h / 2 + 42); }
  if (c.caption) {   // the name shrinks to fit the card (a long name ran past a narrow card's edge)
    font(800, 40, 'Inter'); const cw = ctx.measureText(c.caption).width, fs = cw > w - 36 ? Math.max(24, 40 * (w - 36) / cw) : 40;
    font(800, fs, 'Inter'); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(c.caption, 0, h / 2 - 30); }
  if (c.stats) {   // mini stat chips above the card (user: unknown players need a quick "who is he"): [[value, label], ...], top chip first
    const n = c.stats.length;
    c.stats.forEach(([v, lab], i) => {
      const sk = eBack(pr(ct, (c.statsT != null ? c.statsT : 0.45) + i * 0.18, 0.35)); if (sk <= 0) return;
      const y = -h / 2 - 34 - (n - 1 - i) * 74;
      ctx.save(); ctx.translate(0, y); ctx.scale(sk, sk);
      font(900, 36, 'Inter', '0px'); const vw = ctx.measureText(String(v)).width; font(800, 20, 'Mono', '2px'); const lw = ctx.measureText(lab.toUpperCase()).width;
      const tw = Math.min(w + 30, vw + lw + 54);
      ctx.fillStyle = 'rgba(8,10,15,0.92)'; rrect(-tw / 2, -30, tw, 60, 30); ctx.fill(); ctx.strokeStyle = c.color || '#f1c453'; ctx.lineWidth = 3; ctx.stroke();
      ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; font(900, 36, 'Inter', '0px'); ctx.fillStyle = c.color || '#f1c453'; ctx.fillText(String(v), -tw / 2 + 20, 2);
      font(800, 20, 'Mono', '2px'); ctx.fillStyle = '#e8e8ea'; ctx.fillText(lab.toUpperCase(), -tw / 2 + 32 + vw, 2);
      ctx.restore();
    });
    if (c.statsNote) { font(600, 18, 'Mono', '2px'); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.statsNote.toUpperCase(), 0, h / 2 + 36); }
  }
  ctx.restore();
};
CARDS.pcard.noSlide = true;

// Squad card (built for videos/city-squad-update): a collectible-card walkout. A rarity-coloured light burst, the card enters, the rating counts up, the stat rows pop in
// and a shine sweeps across; gold and elite cards get sparkles. We draw our own stylised player and club shield (never a real photo or crest).
// {type: "scard", name, pos, ovr, rarity: "bronze"|"silver"|"gold"|"elite", player: {kit, skin, hair, gloves, ...}, badge: {colors, text}, ribbon ("FAN PICK"), ribbonColor,
//  rows: [{label, cells: [[value, label], ...]}], foot ("SIM RATING"), entry: "flip"|"drop"|"left"|"right"|"zoom", scale, tilt, dx, snap (no counting: the final numbers show at once; for frame 0),
//  mini (a legend chip: ovr text + pos text only)}
const SCARD_PAL = {
  bronze: { a: '#d8a070', b: '#7a4a26', c: '#f0c9a0', ink: '#2b1a0e', glow: '#e0a56c', panel: 'rgba(43,26,14,0.82)' },
  silver: { a: '#eef1f6', b: '#8f99a8', c: '#ffffff', ink: '#1c2430', glow: '#d3dcea', panel: 'rgba(28,36,48,0.84)' },
  gold: { a: '#fbe597', b: '#b8892a', c: '#fff6cf', ink: '#3a2a06', glow: '#f1c453', panel: 'rgba(58,42,6,0.84)' },
  elite: { a: '#2b3d78', b: '#0a1022', c: '#f1c453', ink: '#f7e7a8', glow: '#f1c453', panel: 'rgba(6,10,26,0.88)' },
};
CARDS.scard = function (c, ct, cx, cy) {
  const pal = SCARD_PAL[c.rarity] || SCARD_PAL.gold, sc = c.scale || 1, w = 520, h = 740, entry = c.entry || 'flip';
  const k = eBack(pr(ct, 0, 0.55)), kf = pr(ct, 0, 0.55); if (kf <= 0) return;
  const ovr = c.ovr != null ? c.ovr : 0, shown = c.snap ? ovr : Math.round(ovr * eOut(pr(ct, 0.35, 0.5)));
  const float = Math.sin(ct * 1.7 + (c.seed || 0)) * 7, sway = Math.sin(ct * 1.1 + (c.seed || 0)) * 0.012;
  // light burst behind the card
  { const b = pr(ct, 0, 0.9), a = (1 - b) * 0.85; if (a > 0) { ctx.save(); ctx.translate(cx + (c.dx || 0), cy); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 620 * sc); g.addColorStop(0, rgba(pal.glow, 0.9 * a)); g.addColorStop(1, rgba(pal.glow, 0)); ctx.fillStyle = g; ctx.fillRect(-700, -900, 1400, 1800);
      if (c.rarity === 'elite' || c.rarity === 'gold') { ctx.fillStyle = rgba(pal.glow, 0.28 * a); for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283 + ct * 0.4; ctx.beginPath(); ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(an - 0.05) * 900, Math.sin(an - 0.05) * 900); ctx.lineTo(Math.cos(an + 0.05) * 900, Math.sin(an + 0.05) * 900); ctx.closePath(); ctx.fill(); } }
      ctx.restore(); } }
  // entry transform
  let tx = 0, ty = 0, sx = 1, sy = 1, rot = 0, al = 1;
  if (entry === 'flip') { sx = Math.max(0.04, Math.abs(Math.cos((1 - Math.min(1, k)) * 1.45))); sy = 0.85 + 0.15 * Math.min(1, k); rot = (1 - Math.min(1, k)) * -0.18; }
  else if (entry === 'drop') { ty = -1100 * (1 - k); rot = 0.12 * (1 - k); }
  else if (entry === 'left') { tx = -900 * (1 - k); rot = -0.25 * (1 - k); }
  else if (entry === 'right') { tx = 900 * (1 - k); rot = 0.25 * (1 - k); }
  else if (entry === 'zoom') { const z = 1 + 1.6 * (1 - Math.min(1, k)); sx = sy = z; al = Math.min(1, kf * 2.2); }
  ctx.save(); ctx.globalAlpha *= al; ctx.translate(cx + (c.dx || 0) + tx, cy + ty + float); ctx.rotate(rot + (c.tilt != null ? c.tilt : 0) + sway); ctx.scale(sx * sc * (1 + 0.01 * ct), sy * sc * (1 + 0.01 * ct));
  const shape = () => { ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + 80); ctx.quadraticCurveTo(-w / 2, -h / 2 + 8, -w / 2 + 64, -h / 2 + 6); ctx.lineTo(-34, -h / 2 + 6); ctx.lineTo(0, -h / 2 + 30); ctx.lineTo(34, -h / 2 + 6);
    ctx.lineTo(w / 2 - 64, -h / 2 + 6); ctx.quadraticCurveTo(w / 2, -h / 2 + 8, w / 2, -h / 2 + 80); ctx.lineTo(w / 2, h / 2 - 70); ctx.quadraticCurveTo(w / 2, h / 2 - 10, w / 2 - 60, h / 2 - 6);
    ctx.lineTo(-w / 2 + 60, h / 2 - 6); ctx.quadraticCurveTo(-w / 2, h / 2 - 10, -w / 2, h / 2 - 70); ctx.closePath(); };
  ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 20;
  const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, pal.a); g.addColorStop(0.5, pal.c); g.addColorStop(1, pal.b); shape(); ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.save(); shape(); ctx.clip();
  // inner field: a darker panel with a faint pattern so the card has depth
  const ig = ctx.createLinearGradient(0, -h / 2, 0, h / 2); ig.addColorStop(0, rgba(pal.b, 0.55)); ig.addColorStop(1, rgba(pal.b, 0.9));
  ctx.fillStyle = ig; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = rgba(pal.c, 0.13); ctx.lineWidth = 3; for (let i = -6; i < 9; i++) { ctx.beginPath(); ctx.moveTo(-w / 2 + i * 70, -h / 2); ctx.lineTo(-w / 2 + i * 70 + 260, h / 2); ctx.stroke(); }
  // the player: chest-up, a little right of centre so the rating column stays clear
  ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h * 0.5 + 60); ctx.clip();
  const p = Object.assign({ front: true, chest: true }, c.player); ctx.globalAlpha *= pr(ct, 0.15, 0.4);
  if (!c.mini) drawPlayer(w * 0.12, h * 0.93, h * 1.18, p, ct, 0, 1);
  ctx.restore();
  // dark panel for the text
  if (!c.mini) { const tg = ctx.createLinearGradient(0, -30, 0, 52); tg.addColorStop(0, 'rgba(0,0,0,0)'); tg.addColorStop(1, pal.panel); ctx.fillStyle = tg; ctx.fillRect(-w / 2, -30, w, 82); }
  if (!c.mini) ctx.fillStyle = pal.panel; if (!c.mini) ctx.fillRect(-w / 2, 52, w, h);
  // shine sweep
  const sh = pr(ct, 1.0, 0.6); if (sh > 0 && sh < 1) { ctx.globalCompositeOperation = 'lighter'; const x = lerp(-w, w, sh); const sg = ctx.createLinearGradient(x - 90, 0, x + 90, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.38)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = sg; ctx.save(); ctx.rotate(0.35); ctx.fillRect(x - 90, -h, 180, 2 * h); ctx.restore(); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
  // frame
  shape(); ctx.lineWidth = 9; ctx.strokeStyle = c.rarity === 'elite' ? '#f1c453' : pal.c; ctx.stroke();
  ctx.save(); ctx.translate(0, 0); ctx.scale(0.965, 0.975); shape(); ctx.lineWidth = 2.5; ctx.strokeStyle = rgba(pal.c, 0.6); ctx.stroke(); ctx.restore();
  if (c.mini) {   // a legend chip: the rating range and the rarity name, nothing else
    const mk = pr(ct, 0.25, 0.3); ctx.save(); ctx.globalAlpha *= mk; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    font(900, 190, 'Inter', '-6px'); ctx.fillStyle = pal.c; ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 16; ctx.fillText(String(c.ovr), 0, -40); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
    font(800, 66, 'Inter', '4px'); ctx.fillText((c.pos || '').toUpperCase(), 0, 118); ctx.restore(); ctx.restore(); return;
  }
  // rating column
  const lx = -w / 2 + 78, ink = pal.ink, tl = pr(ct, 0.3, 0.3); ctx.globalAlpha *= 1;
  ctx.save(); ctx.globalAlpha *= tl; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  font(900, 128, 'Inter', '-4px'); ctx.fillStyle = pal.c; ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 12; ctx.fillText(String(shown), lx, -h / 2 + 150); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  font(800, 44, 'Inter', '2px'); ctx.fillStyle = pal.c; ctx.fillText(c.pos || '', lx, -h / 2 + 202);
  ctx.fillStyle = rgba(pal.c, 0.7); ctx.fillRect(lx - 34, -h / 2 + 222, 68, 4);
  if (c.badge) drawBadge(lx, -h / 2 + 292, 84, c.badge);
  ctx.restore();
  if (c.ribbon) { const rk = eBack(pr(ct, 0.55, 0.35)); if (rk > 0) { font(800, 22, 'Inter', '3px'); const rw = ctx.measureText(c.ribbon.toUpperCase()).width + 34;
    ctx.save(); ctx.translate(w / 2 - rw / 2 - 22, -h / 2 + 62); ctx.scale(rk, rk); ctx.rotate(0.04); ctx.fillStyle = c.ribbonColor || '#3FE0C5'; rrect(-rw / 2, -22, rw, 44, 22); ctx.fill();
    ctx.fillStyle = '#06201c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.ribbon.toUpperCase(), 0, 2); ctx.restore(); } }
  // name, line, stat rows
  const nk = pr(ct, 0.5, 0.3); ctx.save(); ctx.globalAlpha *= nk; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  font(900, 52, 'Inter', '1px'); { const nw = ctx.measureText((c.name || '').toUpperCase()).width, fs = nw > w - 60 ? 52 * (w - 60) / nw : 52; font(900, fs, 'Inter', '1px'); }
  ctx.fillStyle = pal.c; ctx.fillText((c.name || '').toUpperCase(), 0, 96);
  ctx.fillStyle = rgba(pal.c, 0.55); ctx.fillRect(-w * 0.38, 112, w * 0.76, 3);
  ctx.restore();
  (c.rows || []).forEach((row, ri) => {
    const t0 = 0.75 + ri * 0.28, rk = eBack(pr(ct, t0, 0.35)); if (rk <= 0) return;
    const y0 = (c.rows.length === 1 ? 196 : 140) + ri * 112; ctx.save(); ctx.globalAlpha *= Math.min(1, rk); ctx.translate(0, (1 - Math.min(1, rk)) * 26);
    font(700, 17, 'Mono', '4px'); ctx.fillStyle = rgba(pal.c, 0.85); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText((row.label || '').toUpperCase(), 0, y0);
    const n = row.cells.length, cw = (w - 80) / n;
    row.cells.forEach(([v, lab], i) => {
      const x = -w / 2 + 40 + cw * (i + 0.5), val = typeof v === 'number' ? (c.snap ? v : Math.round(v * eOut(pr(ct, t0 + 0.1 + i * 0.05, 0.6)))) : v;
      font(900, 46, 'Inter', '-1px'); ctx.fillStyle = '#ffffff'; ctx.fillText(String(val), x, y0 + 40);
      font(700, 16, 'Mono', '3px'); ctx.fillStyle = rgba(pal.c, 0.8); ctx.fillText(String(lab).toUpperCase(), x, y0 + 72);
      if (i) { ctx.fillStyle = rgba(pal.c, 0.28); ctx.fillRect(-w / 2 + 40 + cw * i - 1, y0 + 18, 2, 70); }
    });
    ctx.restore();
  });
  if (c.foot) { font(600, 14, 'Mono', '3px'); ctx.fillStyle = rgba(pal.c, 0.6); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.foot.toUpperCase(), 0, h / 2 - 26); }
  // sparkles on gold and elite cards
  if (c.rarity === 'gold' || c.rarity === 'elite') {
    const R = rng((c.seed || 3) + 11); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 16; i++) { const x = (R() - 0.5) * (w + 60), y = (R() - 0.5) * (h + 40), ph = R() * 6.28, tw = Math.max(0, Math.sin(ct * 3.2 + ph)) * pr(ct, 0.6, 0.3), r = 5 + R() * 9;
      if (tw <= 0.05) continue; ctx.fillStyle = rgba(pal.c, tw); ctx.beginPath();
      for (let j = 0; j < 8; j++) { const an = j * Math.PI / 4, rr = j % 2 ? r * 0.28 : r * (0.7 + tw * 0.8); ctx.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); } ctx.closePath(); ctx.fill(); }
    ctx.restore(); }
  ctx.restore();
};
CARDS.scard.noSlide = true;

// Stacked stat counter: each new stat counts up big at the bottom and pushes the older ones up, smaller and dimmer.
CARDS.stack = function (c, ct, cx, cy) {
  const items = c.items, size = c.size || 150;
  const shown = items.filter(it => ct >= (it.t || 0));
  shown.forEach((it, i) => {
    const depth = shown.length - 1 - i;
    // how far this item has been pushed up (eases when newer ones arrive)
    let push = 0;
    for (let j = i + 1; j < shown.length; j++) push += eOut(pr(ct, shown[j].t || 0, 0.4));
    const sc = Math.pow(0.5, push), y = cy - push * size * (c.gap || 1.3), al = Math.pow(0.75, push);
    const ink = eOut(pr(ct, it.t || 0, 0.35));
    const v = (it.value) * eOut(pr(ct, (it.t || 0), it.countDur || 0.7));
    const txt = (it.prefix || '') + v.toFixed(it.decimals || 0) + (it.suffix || '');
    ctx.save(); ctx.globalAlpha *= al * ink; ctx.translate(cx + (c.dx || 0), y + (1 - ink) * 40); ctx.scale(sc, sc);
    font(800, size, 'Inter', '-3px'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24;   // stays readable over the pitch and players
    if (it.gold) { const g = ctx.createLinearGradient(0, -size * 0.8, 0, 0); g.addColorStop(0, GOLD[0]); g.addColorStop(1, GOLD[2]); ctx.fillStyle = g; }
    else ctx.fillStyle = it.color || '#f4f2ec';
    ctx.fillText(txt, 0, 0);
    if (it.label) { font(600, 32, 'Inter', '0px'); ctx.fillStyle = '#b3b9c3'; ctx.fillText(it.label, 0, 54); }
    ctx.restore();
    void depth;
  });
};
CARDS.stack.noSlide = true;

// Shot map on the real pitch: each shot pops as a dot with a ring where it was taken (world x, z in metres);
// blocked shots turn red with a cross at blockedT, goals turn gold. Drawn on the grass, under the players.
function drawShotMaps(cam) {
  for (const it of S.cur ? S.cur.cards : []) {
    const c = it.obj, ct = S.t - it.start;
    if (c.type !== 'shotmap' || ct < 0) continue;
    c.shots.forEach((s, i) => {
      const t0 = (s.t != null ? s.t : (c.step || 0.12) * i), k = pr(ct, t0, 0.35);
      if (k <= 0) return;
      const q = toCam(cam, [s.x, 0.02, s.z]);
      if (q[2] < NEAR) return;
      const p = proj(q), m = FOC / q[2] * (c.scale || 1);   // scale: bigger markers for aerial shots
      const bt = s.blocked ? (c.blockedT != null ? c.blockedT + i * 0.06 : null) : null;
      const isB = bt != null && ct >= bt, col = s.goal ? '#f1c453' : isB ? '#ff4d5e' : (s.color || c.color || '#f4f2ec');
      const ring = 1 - pr(ct, t0, 0.6);
      ctx.strokeStyle = col; ctx.lineWidth = Math.max(3, m * 0.14);
      if (ring > 0) { ctx.globalAlpha = ring; ctx.beginPath(); ctx.ellipse(p[0], p[1], m * (1 + 3 * (1 - ring)), m * (1 + 3 * (1 - ring)) * 0.36, 0, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.beginPath(); ctx.ellipse(p[0], p[1], m * 1.1, m * 0.4, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(p[0], p[1], m * 0.6 * eBack(k), m * 0.22 * eBack(k), 0, 0, 7); ctx.fill();
      if (isB) { const r = m * 0.7; ctx.beginPath(); ctx.moveTo(p[0] - r, p[1] - r * 0.4); ctx.lineTo(p[0] + r, p[1] + r * 0.4); ctx.moveTo(p[0] + r, p[1] - r * 0.4); ctx.lineTo(p[0] - r, p[1] + r * 0.4); ctx.stroke(); }
    });
  }
}
CARDS.shotmap = function () {};
CARDS.shotmap.noSlide = true;

// A stylised club badge (shield in club colours with initials). Not a real crest: never draw real club logos.
function drawBadge(x, y, h, b) {
  const w = h * 0.82, c1 = b.colors[0], c2 = b.colors[1] || '#ffffff', c3 = b.colors[2];
  ctx.save(); ctx.translate(x, y);
  const shield = () => { ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, h * 0.05);
    ctx.quadraticCurveTo(w / 2, h * 0.35, 0, h / 2); ctx.quadraticCurveTo(-w / 2, h * 0.35, -w / 2, h * 0.05); ctx.closePath(); };
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
  shield(); ctx.fillStyle = c1; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.save(); shield(); ctx.clip();
  if (b.style === 'stripes') { ctx.fillStyle = c2; for (let i = -3; i <= 3; i += 2) ctx.fillRect(i * w / 7 - w / 14, -h / 2, w / 7, h); }
  else if (b.style === 'diamond') { ctx.fillStyle = c2; ctx.beginPath(); ctx.moveTo(0, -h * 0.4); ctx.lineTo(w * 0.28, -h * 0.14); ctx.lineTo(0, h * 0.12); ctx.lineTo(-w * 0.28, -h * 0.14); ctx.closePath(); ctx.fill();
    if (c3) { ctx.fillStyle = c3; ctx.beginPath(); ctx.moveTo(0, -h * 0.26); ctx.lineTo(w * 0.13, -h * 0.14); ctx.lineTo(0, -h * 0.02); ctx.lineTo(-w * 0.13, -h * 0.14); ctx.closePath(); ctx.fill(); } }
  else { ctx.fillStyle = c2; ctx.fillRect(-w / 2, -h / 2, w, h * 0.26); }   // band across the top
  ctx.restore();
  ctx.strokeStyle = c3 && b.style !== 'diamond' ? c3 : '#f1c453'; ctx.lineWidth = Math.max(2, h * 0.04); shield(); ctx.stroke();
  if (b.text) {   // text is sized to fit inside the shield (it narrows towards the point)
    const diamond = b.style === 'diamond', ty = diamond ? h * 0.3 : h * 0.12, maxW = w * (diamond ? 0.5 : 0.72);
    let fs = h * (diamond ? 0.17 : 0.26);
    font(900, fs, 'Inter', '0px');
    const tw = ctx.measureText(b.text).width;
    if (tw > maxW) { fs *= maxW / tw; font(900, fs, 'Inter', '0px'); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (diamond) { ctx.fillStyle = b.textColor || c2; ctx.fillText(b.text, 0, ty); }
    else { ctx.fillStyle = b.textColor || '#ffffff'; ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = Math.max(2, fs * 0.08); ctx.strokeText(b.text, 0, ty); ctx.fillText(b.text, 0, ty); }
  }
  ctx.restore();
}

// Trophy-cabinet shelf (idea list): a lit glass cabinet whose slots fill as honours are named.
// items: [{kind: ball|cup|worldcup|boot, label, sub, t|at}], slots (total, extra ones stay empty), instant (already full),
// empty slot pulse with emptyT|emptyAt + emptyLabel.
CARDS.shelf = function (c, ct, cx, cy) {
  const n = Math.max(c.slots || 0, c.items.length), cw = c.w || 960, ch = c.h || 420;
  const a = eOut(pr(ct, 0, 0.45));
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(0, (1 - a) * 40);
  // cabinet
  const L = cx - cw / 2, T = cy - ch / 2;
  const g = ctx.createLinearGradient(0, T, 0, T + ch);
  g.addColorStop(0, '#20140c'); g.addColorStop(1, '#0d0805');
  ctx.fillStyle = g; rrect(L, T, cw, ch, 18); ctx.fill();
  ctx.strokeStyle = goldGrad(L, L + cw); ctx.lineWidth = 6; rrect(L, T, cw, ch, 18); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(L + 14, T + 14, cw * 0.18, ch - 28);   // glass glint
  const shelfY = T + ch - 70;
  ctx.fillStyle = goldGrad(L, L + cw); ctx.fillRect(L + 18, shelfY, cw - 36, 10);
  if (c.title) { font(600, 22, 'Mono', '5px'); ctx.fillStyle = '#e2d3ad'; ctx.textAlign = 'center'; ctx.fillText(c.title.toUpperCase(), cx, T - 22); }
  const sw = (cw - 60) / n;
  for (let i = 0; i < n; i++) {
    const x = L + 30 + sw * (i + 0.5), it = c.items[i];
    const t0 = it ? (c.instant ? -1 : (it.t != null ? it.t : 0.3 + i * 0.4)) : null;
    const k = it ? pr(ct, t0, 0.5) : 0;
    if (k <= 0) {   // empty slot
      ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(226,211,173,0.25)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, shelfY - 70, 46, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      if (!it && c.emptyT != null && ct >= c.emptyT) {
        const pk = pr(ct, c.emptyT, 0.4), pulse = 0.6 + 0.4 * Math.sin((ct - c.emptyT) * 6);
        ctx.strokeStyle = rgba(c.emptyColor || '#ff4d5e', pulse); ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(x, shelfY - 70, 46 * (1 + 0.2 * eBack(pk)), 0, 7); ctx.stroke();
        font(800, 54, 'Inter'); ctx.fillStyle = rgba(c.emptyColor || '#ff4d5e', pk); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('?', x, shelfY - 66);
        if (c.emptyLabel) { font(600, 19, 'Mono', '3px'); ctx.textBaseline = 'alphabetic'; ctx.fillText(c.emptyLabel.toUpperCase(), x, shelfY + 44); }
      }
      continue;
    }
    // spotlight cone + item dropping onto the shelf
    const sp = ctx.createRadialGradient(x, shelfY - 60, 0, x, shelfY - 60, sw * 0.7);
    sp.addColorStop(0, `rgba(255,226,150,${0.22 * k})`); sp.addColorStop(1, 'rgba(255,226,150,0)');
    ctx.fillStyle = sp; ctx.fillRect(x - sw, T, sw * 2, ch);
    const drop = (1 - eOut(k)) * -120, s = Math.min(sw * 0.95, c.size || 150);
    ctx.save(); ctx.globalAlpha *= Math.min(1, k * 2);
    drawProp(it.kind || 'ball', x, shelfY + drop, s, it.text);
    ctx.restore();
    if (it.badge) {   // club badge pops in above the trophy
      const bk = eBack(pr(ct, t0 + 0.15, 0.35));
      if (bk > 0) { ctx.save(); ctx.translate(x, T + (c.badgeY || 112)); ctx.scale(bk, bk); drawBadge(0, 0, Math.min(sw * 0.8, c.badgeSize || 120), it.badge); ctx.restore(); }
    }
    const lk = pr(ct, t0 + 0.25, 0.3);
    if (lk > 0) {
      ctx.save(); ctx.globalAlpha *= lk; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      font(700, Math.min(26, sw * 0.17), 'Inter'); ctx.fillStyle = '#f4f2ec'; ctx.fillText(it.label || '', x, shelfY + 42);
      if (it.sub) { font(600, 19, 'Mono', '3px'); ctx.fillStyle = '#e2b84f'; ctx.fillText(String(it.sub).toUpperCase(), x, shelfY + 66 - 0); }
      ctx.restore();
    }
  }
  ctx.restore();
};
CARDS.shelf.noSlide = true;

// Tale of the tape (idea list): two names, bars sliding out from the middle for each stat; the bigger side wins the accent.
// left/right: {name, color}, rows: [{label, left, right, t|at, suffix ("%"), fmt: "comma"}]
CARDS.tape = function (c, ct, cx, cy) {
  const bw = c.w || 960, rows = c.rows, rh = c.rowH || 150, top = cy - (rows.length * rh) / 2;
  const a = eOut(pr(ct, 0, 0.4));
  ctx.save(); ctx.globalAlpha *= a;
  const lc = c.left.color || '#d0263a', rc = c.right.color || '#e8e8ea';
  font(800, 46, 'Inter', '-1px'); ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left'; ctx.fillStyle = '#f4f2ec'; ctx.fillText(c.left.name, cx - bw / 2, top - 30);
  ctx.textAlign = 'right'; ctx.fillText(c.right.name, cx + bw / 2, top - 30);
  ctx.fillStyle = lc; ctx.fillRect(cx - bw / 2, top - 18, 80, 6); ctx.fillStyle = rc; ctx.fillRect(cx + bw / 2 - 80, top - 18, 80, 6);
  rows.forEach((r, i) => {
    const t0 = r.t != null ? r.t : 0.3 + i * 0.5, k = ease(pr(ct, t0, 0.9));
    const y = top + i * rh + rh * 0.55, mx = Math.max(r.left, r.right), half = bw / 2 - 20;
    // scale bars so the difference reads: the smaller side is measured against the bigger, from a floor
    const floor = r.floor != null ? r.floor : 0, wl = half * (r.left - floor) / (mx - floor), wr = half * (r.right - floor) / (mx - floor);
    font(600, 22, 'Mono', '4px'); ctx.fillStyle = '#9aa1ad'; ctx.textAlign = 'center'; ctx.fillText(r.label.toUpperCase(), cx, y - 46);
    ctx.fillStyle = 'rgba(255,255,255,0.06)'; rrect(cx - half - 10, y - 26, half * 2 + 20, 52, 26); ctx.fill();
    ctx.fillStyle = lc; rrect(cx - 4 - wl * k, y - 20, wl * k, 40, 20); ctx.fill();
    ctx.fillStyle = rc; rrect(cx + 4, y - 20, wr * k, 40, 20); ctx.fill();
    const f = v => (c.decimals ? v.toFixed(c.decimals) : c.comma === false ? String(Math.round(v)) : Math.round(v).toLocaleString('en-GB'));
    const vk = pr(ct, t0 + 0.2, 0.8);
    font(r.left >= r.right ? 900 : 700, 50, 'Inter', '-1px'); ctx.textAlign = 'left';
    ctx.fillStyle = r.left >= r.right ? (c.win || '#f1c453') : '#cfd3da'; if (vk > 0) ctx.fillText(f(r.left * eOut(vk)) + (r.suffix || ''), cx - bw / 2, y + 72);
    font(r.right > r.left ? 900 : 700, 50, 'Inter', '-1px'); ctx.textAlign = 'right';
    ctx.fillStyle = r.right > r.left ? (c.win || '#f1c453') : '#cfd3da'; if (vk > 0) ctx.fillText(f(r.right * eOut(vk)) + (r.suffix || ''), cx + bw / 2, y + 72);
  });
  const capT = c.captionT != null ? c.captionT : c.captionAt;
  if (c.caption && capT != null && ct >= capT) {
    const pk = eBack(pr(ct, capT, 0.35)), y = top + rows.length * rh + 70;
    ctx.save(); ctx.translate(cx, y); ctx.scale(pk, pk);
    font(700, 28, 'Mono', '3px'); const tw = ctx.measureText(c.caption.toUpperCase()).width + 60;
    ctx.fillStyle = c.captionColor || '#f1c453'; rrect(-tw / 2, -32, tw, 64, 32); ctx.fill();
    ctx.fillStyle = '#16130e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.caption.toUpperCase(), 0, 2);
    ctx.restore();
  }
  ctx.restore();
};
CARDS.tape.noSlide = true;

// Knockout tally (idea list: penalty-shootout dots): a row of circles, one per game, each with a small label underneath.
// `done` are already filled; the next one fills at `newAt`/`newT` with a slam. `mark: "x"` (red cross) or "check" (green tick).
// title, left/right labels for who the tally is about, `score` shows "done / n" big under the row.
CARDS.tally = function (c, ct, cx, cy) {
  if (c.items) return CARDS.tally.seq(c, ct, cx, cy);
  const n = c.n || 6, r = c.r || 58, gap = c.gap || 30, w = n * r * 2 + (n - 1) * gap, a = eOut(pr(ct, 0, 0.35));
  const filled = (c.done || 0) + (c.newT != null && ct >= c.newT ? 1 : 0);
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = 'rgba(8,10,15,0.72)'; rrect(cx - w / 2 - 40, cy - r - 90, w + 80, r * 2 + 200, 28); ctx.fill();
  if (c.title) { font(600, 24, 'Mono', '5px'); ctx.fillStyle = '#c9ced6'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(c.title.toUpperCase(), cx, cy - r - 44); }
  const col = c.mark === 'check' ? '#2ecc71' : '#ff4d5e';
  for (let i = 0; i < n; i++) {
    const x = cx - w / 2 + r + i * (2 * r + gap), on = i < filled, isNew = c.newT != null && i === (c.done || 0);
    const k = isNew ? pr(ct, c.newT, 0.3) : on ? 1 : 0;
    ctx.lineWidth = 5; ctx.strokeStyle = on ? col : 'rgba(255,255,255,0.22)';
    ctx.beginPath(); ctx.arc(x, cy, r, 0, 7); ctx.stroke();
    if (k > 0) {
      const sc = isNew ? lerp(1.8, 1, eOut(k)) : 1;
      ctx.save(); ctx.translate(x, cy); ctx.scale(sc, sc); ctx.globalAlpha *= Math.min(1, k * 2);
      ctx.fillStyle = rgba(col, 0.22); ctx.beginPath(); ctx.arc(0, 0, r - 4, 0, 7); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath();
      if (c.mark === 'check') { ctx.moveTo(-r * 0.4, 0); ctx.lineTo(-r * 0.1, r * 0.32); ctx.lineTo(r * 0.45, -r * 0.35); }
      else { const q = r * 0.38; ctx.moveTo(-q, -q); ctx.lineTo(q, q); ctx.moveTo(q, -q); ctx.lineTo(-q, q); }
      ctx.stroke(); ctx.restore();
    }
    if (c.labels && c.labels[i]) {
      font(700, 19, 'Mono', '1px'); ctx.fillStyle = on ? '#f4f2ec' : '#7d838e'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      String(c.labels[i]).split('\n').forEach((l, j) => ctx.fillText(l.toUpperCase(), x, cy + r + 38 + j * 24));
    }
  }
  if (c.score) {
    font(800, 40, 'Inter', '-1px'); ctx.textAlign = 'center'; ctx.fillStyle = '#f4f2ec';
    ctx.fillText(c.score.replace('{n}', filled), cx, cy + r + 98);
  }
  ctx.restore();
};
CARDS.tally.noSlide = true;
// Sequence mode: each slot has its own mark and time, e.g. seven wins then three defeats.
// items: [{mark: "check"|"x", t|at, label}], r, gap, title, score ("{w}–{l}" counts the marks shown so far), rows (slots per row, default all)
CARDS.tally.seq = function (c, ct, cx, cy) {
  const I = c.items, n = I.length, per = c.perRow || n, rowsN = Math.ceil(n / per), r = c.r || 40, gap = c.gap || 18, rg = c.rowGap || 34;
  const w = per * r * 2 + (per - 1) * gap, h = rowsN * r * 2 + (rowsN - 1) * rg, a = eOut(pr(ct, 0, 0.3));
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = 'rgba(8,10,15,0.72)'; rrect(cx - w / 2 - 36, cy - h / 2 - (c.title ? 84 : 36), w + 72, h + (c.title ? 84 : 36) + (c.score ? 104 : 36), 28); ctx.fill();
  if (c.title) { font(600, 24, 'Mono', '5px'); ctx.fillStyle = '#c9ced6'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(c.title.toUpperCase(), cx, cy - h / 2 - 34); }
  let W = 0, L = 0;
  I.forEach((it, i) => {
    const col = i % per, row = Math.floor(i / per), x = cx - w / 2 + r + col * (2 * r + gap), y = cy - h / 2 + r + row * (2 * r + rg);
    const k = pr(ct, it.t || 0, it.mark === 'x' ? 0.28 : 0.2), mc = it.mark === 'x' ? '#ff4d5e' : '#2ecc71';
    ctx.lineWidth = 4; ctx.strokeStyle = k > 0 ? mc : 'rgba(255,255,255,0.22)'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
    if (k > 0) {
      if (it.mark === 'x') L++; else W++;
      const sc = lerp(it.mark === 'x' ? 2.2 : 1.6, 1, eOut(k));
      ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.globalAlpha *= Math.min(1, k * 2.5);
      ctx.fillStyle = rgba(mc, 0.25); ctx.beginPath(); ctx.arc(0, 0, r - 3, 0, 7); ctx.fill();
      ctx.strokeStyle = mc; ctx.lineWidth = r * 0.2; ctx.lineCap = 'round'; ctx.beginPath();
      if (it.mark === 'x') { const q = r * 0.38; ctx.moveTo(-q, -q); ctx.lineTo(q, q); ctx.moveTo(q, -q); ctx.lineTo(-q, q); }
      else { ctx.moveTo(-r * 0.4, 0); ctx.lineTo(-r * 0.1, r * 0.32); ctx.lineTo(r * 0.45, -r * 0.35); }
      ctx.stroke(); ctx.restore();
    }
    if (it.label) { font(700, 17, 'Mono', '1px'); ctx.fillStyle = k > 0 ? '#f4f2ec' : '#7d838e'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(String(it.label).toUpperCase(), x, y + r + 26); }
  });
  if (c.score) { font(800, 50, 'Inter', '-1px'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#f4f2ec';
    ctx.fillText(c.score.replace('{w}', W).replace('{l}', L), cx, cy + h / 2 + 76); }
  ctx.restore();
};

// The referee's red card: an arm swings up from the bottom of the frame holding the card, which glows and shakes.
CARDS.redcard = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.45)), sh = ct > 0.45 && ct < 0.8 ? Math.sin(ct * 70) * 8 * (1 - (ct - 0.45) / 0.35) : 0;
  if (k <= 0) return;
  ctx.save(); ctx.translate(cx + (c.dx || 180) + sh, cy + (1 - k) * 700); ctx.rotate(lerp(0.5, c.rot != null ? c.rot : 0.12, k));
  ctx.fillStyle = '#111318'; rrect(-36, 40, 72, 520, 30); ctx.fill();              // black referee sleeve
  ctx.fillStyle = '#e2b08c'; ctx.beginPath(); ctx.ellipse(0, 30, 46, 52, 0, 0, 7); ctx.fill();   // hand
  const g = ctx.createRadialGradient(0, -120, 10, 0, -120, 260); g.addColorStop(0, c.color ? 'rgba(255,220,40,0.45)' : 'rgba(255,40,60,0.45)'); g.addColorStop(1, 'rgba(255,40,60,0)');
  ctx.fillStyle = g; ctx.fillRect(-300, -420, 600, 600);
  ctx.fillStyle = c.color || '#e3132b'; rrect(-95, -270, 190, 270, 14); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rrect(-95, -270, 60, 270, 14); ctx.fill();
  ctx.fillStyle = '#e2b08c'; ctx.beginPath(); ctx.ellipse(-60, -20, 26, 40, -0.3, 0, 7); ctx.fill();   // thumb over the card
  ctx.restore();
  if (c.label && ct > 0.5) { const a = pr(ct, 0.5, 0.3); ctx.save(); ctx.globalAlpha *= a; font(800, 44, 'Inter'); ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 8; const lx = cx + (c.dx || 180), ly = cy - 310; ctx.strokeText(c.label, lx, ly); ctx.fillText(c.label, lx, ly); ctx.restore(); }
};
CARDS.redcard.noSlide = true;

// Viral "shout" text (meme-thumbnail style): heavy slanted caps, yellow fill, thick black outline, white glow, tilted,
// popping in with an overshoot. "\n" splits lines; each line is auto-fitted to `w` (default 1000px) up to `size`.
// text, size (max px, default 190), color, stroke, rot (radians, default -0.07), skew (default -0.18), w, glow (colour or false)
CARDS.shout = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.35)), a = pr(ct, 0, 0.12);
  if (k <= 0) return;
  const lines = String(c.text).split('\n'), maxW = c.w || 1000, gap = c.gap != null ? c.gap : 0.92;
  const sizes = lines.map(l => { font(900, 100, 'Inter', '-2px'); return Math.min(c.size || 190, 100 * maxW / Math.max(1, ctx.measureText(l).width)); });
  const total = sizes.reduce((m, z) => m + z * gap, 0);
  const sh = ct < 0.6 ? Math.sin(ct * 60) * 6 * (1 - ct / 0.6) : 0;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx + sh, cy); ctx.rotate(c.rot != null ? c.rot : -0.07);
  ctx.scale(0.4 + 0.6 * k, 0.4 + 0.6 * k); ctx.transform(1, 0, c.skew != null ? c.skew : -0.18, 1, 0, 0);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  let y = -total / 2;
  lines.forEach((l, i) => {
    const z = sizes[i]; y += z * gap; font(900, z, 'Inter', '-2px');
    if (c.glow !== false) { ctx.save(); ctx.shadowColor = c.glow || 'rgba(255,255,255,0.75)'; ctx.shadowBlur = z * 0.35; ctx.strokeStyle = 'rgba(0,0,0,0)'; ctx.fillStyle = c.stroke || '#0a0a0a'; ctx.fillText(l, 0, y); ctx.restore(); }
    ctx.lineWidth = z * 0.2; ctx.strokeStyle = c.stroke || '#0a0a0a'; ctx.strokeText(l, 0, y);   // fat outline
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(l, z * 0.04, y + z * 0.06);                  // drop shadow inside the outline
    const g = ctx.createLinearGradient(0, y - z * 0.8, 0, y); g.addColorStop(0, c.color2 || '#fff36b'); g.addColorStop(1, c.color || '#ffc400');
    ctx.fillStyle = g; ctx.fillText(l, 0, y);
  });
  ctx.restore();
};
CARDS.shout.noSlide = true;

// Chalkboard tally: a wooden-framed blackboard; chalk tally marks (gates of five) draw themselves one by one.
// n marks, done already drawn, next one at newAt/newT; title and score in chalk handwriting.
function chalkLine(x1, y1, x2, y2, k, seed, w, col) {
  const R = rng(seed), xe = lerp(x1, x2, k), ye = lerp(y1, y2, k);
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = col || 'rgba(245,245,238,0.92)'; ctx.lineWidth = w || 9;
  ctx.beginPath(); ctx.moveTo(x1, y1); const steps = 10;
  for (let i = 1; i <= steps; i++) { const u = i / steps; ctx.lineTo(lerp(x1, xe, u) + (R() - 0.5) * 3, lerp(y1, ye, u) + (R() - 0.5) * 3); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20,32,26,0.45)'; ctx.lineWidth = 2;   // chalk grain, painted in board colour (erasing pixels punched holes through the frame)
  for (let i = 0; i < 6; i++) { const u = R(); ctx.beginPath(); ctx.moveTo(lerp(x1, xe, u) - 4, lerp(y1, ye, u) - 3); ctx.lineTo(lerp(x1, xe, u) + 3, lerp(y1, ye, u) + 2); ctx.stroke(); }
  ctx.restore();
}
CARDS.chalk = function (c, ct, cx, cy) {
  const bw = c.w || 900, bh = c.h || 560, n = c.n || 6, a = eOut(pr(ct, 0, 0.4));
  const push = 1 + Math.min(c.pushMax || 0.1, (c.push != null ? c.push : 0.022) * ct);   // a slow push-in so a finished tally never sits still
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.rotate((c.tilt != null ? c.tilt : -0.02) + Math.sin(ct * 0.9) * 0.006); ctx.scale(push, push);
  ctx.fillStyle = '#5b3a1e'; rrect(-bw / 2 - 22, -bh / 2 - 22, bw + 44, bh + 44, 12); ctx.fill();
  const g = ctx.createRadialGradient(0, 0, 50, 0, 0, bw * 0.7); g.addColorStop(0, '#2c3a33'); g.addColorStop(1, '#1b2420');
  ctx.fillStyle = g; ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
  const R = rng(3); ctx.fillStyle = 'rgba(255,255,255,0.035)';   // old chalk smudges
  for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.ellipse((R() - 0.5) * bw, (R() - 0.5) * bh, 60 + R() * 120, 20 + R() * 40, R() * 3, 0, 7); ctx.fill(); }
  font(400, 54, 'Marker'); ctx.fillStyle = 'rgba(245,245,238,0.92)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (c.title) ctx.fillText(c.title, 0, -bh / 2 + 70);
  // tally marks, gates of five
  const done = (c.done || 0) + (c.newT != null && ct >= c.newT ? 1 : 0), mh = 150, sp = 46, top = -40;
  const groups = Math.ceil(n / 5), gw = 4 * sp + 70, total = groups * gw + (groups - 1) * 60;
  if (c.rows) {   // several tally rows (built for videos/city-part-9: W / D / L), each with a chalk label and a running count: rows: [{label, n, t|at, step, color}]
    const rh = c.rowH || 140, top0 = -bh / 2 + (c.title ? 135 : 70), rsp = 40;
    c.rows.forEach((r, ri) => {
      const t0 = r.t != null ? r.t : 0.4 + ri * 0.8, st = r.step || 0.14, k0 = pr(ct, t0 - 0.25, 0.3); if (k0 <= 0) return;
      const y = top0 + ri * rh, col = r.color || 'rgba(245,245,238,0.92)'; let cnt = 0;
      ctx.save(); ctx.globalAlpha *= k0; font(400, 72, 'Marker'); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(r.label, -bw / 2 + 80, y + rh * 0.42); ctx.restore();
      for (let i = 0; i < r.n; i++) {
        const gi = Math.floor(i / 5), j = i % 5, gx = -bw / 2 + 175 + gi * (4 * rsp + 70), k = pr(ct, t0 + i * st, 0.25); if (k <= 0) continue; if (k >= 1) cnt++;
        if (j < 4) chalkLine(gx + j * rsp, y + 8, gx + j * rsp + 5, y + rh * 0.78, k, 31 + ri * 9 + i);
        else chalkLine(gx - 20, y + rh * 0.62, gx + 3 * rsp + 24, y + rh * 0.18, k, 31 + ri * 9 + i);
      }
      const ck = pr(ct, t0 + Math.max(0, r.n - 1) * st, 0.2); if (ck <= 0) return;
      const pop = 1 + 0.35 * Math.max(0, 1 - (ct - t0 - Math.max(0, r.n - 1) * st) / 0.35);
      ctx.save(); ctx.translate(bw / 2 - 80, y + rh * 0.42); ctx.scale(pop, pop); font(400, 84, 'Marker'); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(r.n ? cnt : 0), 0, 0);
      if (!r.n) { ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(0, 0, 62, 54, -0.2, 0, 6.28 * ck); ctx.stroke(); }
      ctx.restore();
    });
  }
  for (let i = 0; i < (c.rows ? 0 : n); i++) {
    const gi = Math.floor(i / 5), j = i % 5, gx = -total / 2 + gi * (gw + 60);
    const isNew = c.newT != null && i === (c.done || 0);
    const k = i < (c.done || 0) ? 1 : isNew ? pr(ct, c.newT, 0.35) : c.step ? pr(ct, (c.start || 0.4) + (i - (c.done || 0)) * c.step, 0.3) : 0;
    if (k <= 0) continue;
    if (j < 4) chalkLine(gx + j * sp, top, gx + j * sp + 6, top + mh, k, 11 + i);
    else chalkLine(gx - 22, top + mh * 0.8, gx + 3 * sp + 26, top + mh * 0.15, k, 11 + i);
    if (c.labels && c.labels[i] && k >= 1) { font(400, 22, 'Marker'); ctx.fillStyle = 'rgba(245,245,238,0.6)'; ctx.fillText(c.labels[i], j < 4 ? gx + j * sp + 3 : gx + 3 * sp + 40, top + mh + 34 + (j % 2) * 26); }
  }
  void done;
  if (c.score) { font(400, 64, 'Marker'); ctx.fillStyle = c.scoreColor || '#ff8a8a'; ctx.fillText(c.score, 0, bh / 2 - 60); }
  ctx.restore();
};
CARDS.chalk.noSlide = true;

// Matchday tickets (idea list): a fanned stack of paper tickets, one per game, each stamped as it's named.
// tickets: [{comp, teams, score, date, stamp, stampColor}], stamp text (e.g. "LOST"; per ticket or for all) + stampColor (default red) + stampDx (sideways offset, default 40; use 110 on a short ticket so a short word clears the team names), stampDy (default 10; 55 = over the score row), stampScale, done/newAt like the tally.
CARDS.tickets = function (c, ct, cx, cy) {
  const T = c.tickets, n = T.length, tw = c.tw || 560, th = c.th || 210, a = eOut(pr(ct, 0, 0.4));
  const shown = (c.done || 0) + (c.newT != null && ct >= c.newT ? 1 : 0);
  ctx.save(); ctx.globalAlpha *= a;
  T.forEach((tk, i) => {
    const isNew = c.newT != null && i === (c.done || 0), k = i < (c.done || 0) ? 1 : isNew ? eOut(pr(ct, c.newT, 0.45)) : 0;
    if (k <= 0 && !c.showAll) return;
    const ang = (i - (n - 1) / 2) * 0.09, ox = (i - (n - 1) / 2) * 52 + (c.dx || 40), oy = Math.abs(i - (n - 1) / 2) * 12 + (1 - k) * 300;
    ctx.save(); ctx.translate(cx + ox, cy + oy); ctx.rotate(ang);
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#f3ead2'; rrect(-tw / 2, -th / 2, tw, th, 14); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
    ctx.fillStyle = tk.color || '#1f3b7a'; ctx.fillRect(-tw / 2, -th / 2, 26, th);
    ctx.strokeStyle = 'rgba(60,40,10,0.35)'; ctx.setLineDash([6, 8]); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(tw / 2 - 120, -th / 2 + 10); ctx.lineTo(tw / 2 - 120, th / 2 - 10); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#2a2116'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    font(700, 20, 'Mono', '3px'); ctx.fillText(tk.comp.toUpperCase(), -tw / 2 + 50, -th / 2 + 44);
    font(800, 36, 'Inter', '-0.5px'); ctx.fillText(tk.teams, -tw / 2 + 50, -th / 2 + 96);
    font(800, 52, 'Inter', '-1px'); ctx.fillText(tk.score, -tw / 2 + 50, -th / 2 + 160);
    ctx.save(); ctx.translate(tw / 2 - 60, 0); ctx.rotate(-Math.PI / 2); { let fs = 18; font(700, fs, 'Mono', '3px'); const dw = ctx.measureText(tk.date.toUpperCase()).width; if (dw > th - 36) { fs = Math.max(10, fs * (th - 36) / dw); font(700, fs, 'Mono', '2px'); } }   // the stub date always fits inside the ticket
    ctx.textAlign = 'center'; ctx.fillText(tk.date.toUpperCase(), 0, 6); ctx.restore();
    const stp = tk.stamp || c.stamp, stc = tk.stampColor || c.stampColor || '#d6283b';
    if (stp && k >= 1) {
      const sk = isNew ? pr(ct, c.newT + 0.45, 0.2) : 1;
      if (sk > 0) {
        const ssc = c.stampScale || 1; ctx.save(); ctx.translate(c.stampDx != null ? c.stampDx : 40, c.stampDy != null ? c.stampDy : 10); ctx.rotate(-0.18); ctx.scale(ssc * lerp(2, 1, eOut(sk)), ssc * lerp(2, 1, eOut(sk))); ctx.globalAlpha *= 0.88;
        font(900, 64, 'Inter', '4px'); const sw = ctx.measureText(stp).width + 40;
        ctx.strokeStyle = stc; ctx.lineWidth = 7; rrect(-sw / 2, -44, sw, 88, 10); ctx.stroke();
        ctx.fillStyle = stc; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(stp, 0, 4);
        ctx.restore();
      }
    }
    ctx.restore();
  });
  if (c.count) { font(800, 44, 'Inter', '-1px'); ctx.fillStyle = '#f4f2ec'; ctx.textAlign = 'center'; ctx.fillText(c.count.replace('{n}', shown), cx, cy + th / 2 + 140); }
  ctx.restore();
};
CARDS.tickets.noSlide = true;

// Polaroid photo prop that spins in and can rip in half (virality: "something breaks" before 3s).
// scene: "bath" draws a young player (photo.player) leaning over a baby in a tub with bubbles; caption under the picture.
// ripT|ripAt: the photo tears down a jagged line, halves fly apart with a shake. Without ripT it simply stays.
function drawPhotoScene(c, w, h, t) {
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#d9e8f2'); g.addColorStop(1, '#b8cfdf');
  ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 6; i++) ctx.fillRect(-w / 2 + i * w / 6, -h / 2, 2, h * 0.55);   // tiled wall
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; for (let j = 0; j < 4; j++) ctx.fillRect(-w / 2, -h / 2 + j * h * 0.14, w, 2);
  const pl = c.player || {};
  ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
  drawPlayer(-w * 0.12, h * 0.62, h * 1.1, Object.assign({ front: true }, pl), t, 0, 1);
  // tub
  ctx.fillStyle = '#f4f7fa'; ctx.beginPath(); ctx.ellipse(w * 0.08, h * 0.3, w * 0.34, h * 0.12, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#e3ebf2'; ctx.fillRect(-w * 0.26, h * 0.18, w * 0.68, h * 0.13);
  ctx.fillStyle = '#9fd0f0'; ctx.beginPath(); ctx.ellipse(w * 0.08, h * 0.18, w * 0.34, h * 0.05, 0, 0, 7); ctx.fill();
  // baby
  ctx.fillStyle = c.babySkin || '#8a5a3c'; ctx.beginPath(); ctx.arc(w * 0.12, h * 0.1, h * 0.075, 0, 7); ctx.fill();
  ctx.fillStyle = '#1a1210'; ctx.beginPath(); ctx.arc(w * 0.12, h * 0.07, h * 0.06, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
  // bubbles
  const R = rng(5);
  for (let i = 0; i < 18; i++) { const bx = w * (-0.2 + R() * 0.6), by = h * 0.16 - ((t * 30 * (0.5 + R()) + R() * 200) % (h * 0.5)), br = 4 + R() * 10;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by, br, 0, 7); ctx.stroke(); }
  ctx.restore();
}
// Photo scene "goal" (built for videos/real-arsenal): a night match snapped from the pitch: floodlit sky, a crowd band in `crowd` colours, the goal and its net behind,
// the `player` full-length in front (his look; `action` = a loop pose such as "fold" or "celebrate"), and a camera-flash glint. {type: "photo", scene: "goal", player, crowd, caption}
function drawPhotoGoal(c, w, h, t) {
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#0a1222'); g.addColorStop(0.5, '#1c2b47'); g.addColorStop(0.5, '#2e7a39'); g.addColorStop(1, '#1f5a29');
  ctx.fillStyle = g; ctx.fillRect(-w / 2, -h / 2, w, h);
  for (const sx of [-1, 1]) { const rg = ctx.createRadialGradient(sx * w * 0.42, -h * 0.46, 0, sx * w * 0.42, -h * 0.46, w * 0.45); rg.addColorStop(0, 'rgba(255,250,225,0.85)'); rg.addColorStop(1, 'rgba(255,250,225,0)');
    ctx.fillStyle = rg; ctx.fillRect(-w / 2, -h / 2, w, h * 0.6); }
  const R = rng(13), cols = c.crowd || ['#d6283b', '#ffffff'];
  for (let i = 0; i < 520; i++) { const x = -w / 2 + R() * w, y = -h * 0.3 + R() * h * 0.27; ctx.fillStyle = cols[Math.floor(R() * cols.length)]; ctx.globalAlpha = 0.55 + R() * 0.4; ctx.fillRect(x, y, 5, 6); }
  ctx.globalAlpha = 1; ctx.fillStyle = '#10151f'; ctx.fillRect(-w / 2, -h * 0.035, w, h * 0.045);   // ad board
  ctx.strokeStyle = '#f4f4f4'; ctx.lineWidth = 7; const gx = w * 0.16, gw = w * 0.62, gt = -h * 0.12, gb = h * 0.06;
  ctx.beginPath(); ctx.moveTo(gx - gw / 2, gb); ctx.lineTo(gx - gw / 2, gt); ctx.lineTo(gx + gw / 2, gt); ctx.lineTo(gx + gw / 2, gb); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5;
  for (let x = gx - gw / 2; x <= gx + gw / 2; x += 14) { ctx.beginPath(); ctx.moveTo(x, gt); ctx.lineTo(x + 6, gb); ctx.stroke(); }
  for (let y = gt; y <= gb; y += 14) { ctx.beginPath(); ctx.moveTo(gx - gw / 2, y); ctx.lineTo(gx + gw / 2, y); ctx.stroke(); }
  ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -h / 2, w, h); ctx.clip();
  drawPlayer(-w * 0.06, h * 0.5, h * 0.95, Object.assign({ front: true }, c.player || {}), t, 0, 1);
  ctx.restore();
  const fk = Math.max(0, 1 - Math.abs(t - (c.flashT != null ? c.flashT : 0.5)) / 0.18);   // a press photographer's flash goes off
  if (fk > 0) { const fg = ctx.createRadialGradient(w * 0.3, -h * 0.3, 0, w * 0.3, -h * 0.3, w * 0.9); fg.addColorStop(0, 'rgba(255,255,255,' + 0.85 * fk + ')'); fg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = fg; ctx.fillRect(-w / 2, -h / 2, w, h); }
}
CARDS.photo = function (c, ct, cx, cy) {
  const W0 = c.w || 640, H0 = c.h || 720, pad = 34, bottom = 130, ih = H0 - pad - bottom, iw = W0 - pad * 2;
  const k = eOut(pr(ct, 0, c.spin || 0.9));
  const ripT = c.ripT, rk = ripT != null ? pr(ct, ripT, 0.6) : 0;
  if (rk >= 1 && c.vanish !== false) return;
  ctx.save();
  ctx.translate(cx, cy); ctx.rotate(lerp(-0.6, c.tilt != null ? c.tilt : -0.05, k)); ctx.scale(lerp(0.6, 1, k), lerp(0.6, 1, k));
  ctx.globalAlpha *= Math.min(1, k * 2) * (1 - rk * 0.9);
  const half = (side) => {
    ctx.save();
    // jagged tear line down the middle
    ctx.beginPath();
    const R = rng(9), pts = []; for (let y = -H0 / 2; y <= H0 / 2; y += 40) pts.push([(R() - 0.5) * 40, y]);
    if (side === 0) ctx.rect(-W0 / 2 - 50, -H0 / 2 - 50, W0 + 100, H0 + 100);   // whole photo, no tear seam
    else if (side < 0) { ctx.moveTo(-W0 / 2 - 2, -H0 / 2 - 2); pts.forEach(p => ctx.lineTo(...p)); ctx.lineTo(-W0 / 2 - 2, H0 / 2 + 2); }
    else { ctx.moveTo(W0 / 2 + 2, -H0 / 2 - 2); pts.forEach(p => ctx.lineTo(...p)); ctx.lineTo(W0 / 2 + 2, H0 / 2 + 2); }
    ctx.closePath(); ctx.clip();
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#f7f4ec'; ctx.fillRect(-W0 / 2, -H0 / 2, W0, H0); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
    ctx.save(); ctx.translate(0, -H0 / 2 + pad + ih / 2); ctx.beginPath(); ctx.rect(-iw / 2, -ih / 2, iw, ih); ctx.clip();
    if (c.scene === 'bath') drawPhotoScene(c, iw, ih, ct);
    else if (c.scene === 'goal') drawPhotoGoal(c, iw, ih, ct);
    ctx.filter = 'none'; ctx.fillStyle = 'rgba(160,110,40,0.12)'; ctx.fillRect(-iw / 2, -ih / 2, iw, ih);   // old-photo warmth
    ctx.restore();
    if (c.caption) { font(400, 54, 'Marker'); ctx.fillStyle = '#2a2a33'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.caption, 0, H0 / 2 - bottom / 2 + 4); }
    ctx.restore();
  };
  if (ripT == null || ct < ripT) half(0);
  else {
    const e = eOut(rk);
    ctx.save(); ctx.translate(-e * 420, e * 120); ctx.rotate(-e * 0.6); half(-1); ctx.restore();
    ctx.save(); ctx.translate(e * 420, e * 160); ctx.rotate(e * 0.7); half(1); ctx.restore();
  }
  ctx.restore();
};
CARDS.photo.noSlide = true;

// A handwritten letter that writes itself: paper sheet, a date in the corner and lines of handwriting appearing.
// Content is never put in the person's mouth: lines are illegible scribbles unless `lines` are given (only real quotes).
CARDS.letter = function (c, ct, cx, cy) {
  const w = c.w || 620, h = c.h || 780, a = eOut(pr(ct, 0, 0.6));
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy + (1 - a) * 60); ctx.rotate(c.tilt != null ? c.tilt : 0.04);
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 16;
  ctx.fillStyle = '#fbf8f0'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(80,120,190,0.25)'; ctx.lineWidth = 2;
  for (let y = -h / 2 + 140; y < h / 2 - 40; y += 46) { ctx.beginPath(); ctx.moveTo(-w / 2 + 30, y); ctx.lineTo(w / 2 - 30, y); ctx.stroke(); }
  font(400, 34, 'Marker'); ctx.fillStyle = '#1e2a55'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  if (c.date) ctx.fillText(c.date, w / 2 - 40, -h / 2 + 90);
  const R = rng(17), rows = Math.floor((h - 200) / 46), wk = pr(ct, 0.5, c.write || 2.5);
  ctx.strokeStyle = '#1e2a55'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
  for (let r = 0; r < rows; r++) {
    const y = -h / 2 + 132 + r * 46, len = (w - 120) * (r === rows - 1 ? 0.4 : 0.75 + R() * 0.25), rowK = clamp(wk * rows - r, 0, 1);
    if (rowK <= 0) break;
    ctx.beginPath(); let x = -w / 2 + 50; ctx.moveTo(x, y);
    const end = x + len * rowK;
    while (x < end) { const s = 8 + R() * 10; ctx.quadraticCurveTo(x + s / 2, y - 10 - R() * 8, x + s, y - R() * 3); x += s; if (R() < 0.12) { x += 14; ctx.moveTo(x, y); } }
    ctx.stroke();
  }
  ctx.restore();
};
CARDS.letter.noSlide = true;

// Wall-calendar time-lapse: big year pages tear off and fly away, from `from` to `to` over `dur` seconds (accelerating),
// then the last page lands with a slam. `caption` under the final year. Good for "N years later" jumps.
CARDS.calendar = function (c, ct, cx, cy) {
  const a = eOut(pr(ct, 0, 0.3)), w = c.w || 560, h = c.h || 640, from = c.from, to = c.to, n = to - from;
  const k = pr(ct, c.start || 0.5, c.dur || 2.2), f = Math.pow(k, 1.6) * n, cur = Math.min(to, from + Math.floor(f));
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy);
  const page = (yr, x, y, rot, al) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= al;
    ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 30; ctx.shadowOffsetY = 12;
    ctx.fillStyle = '#f7f4ec'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
    ctx.fillStyle = c.color || '#d6283b'; ctx.fillRect(-w / 2, -h / 2, w, 120);
    font(800, 36, 'Mono', '8px'); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText((c.title || 'YEAR').toUpperCase(), 0, -h / 2 + 62);
    font(900, Math.min(230, w * 0.34), 'Inter', '-6px'); ctx.fillStyle = '#16181d'; ctx.fillText(String(yr), 0, 40);
    ctx.fillStyle = 'rgba(22,24,29,0.12)'; for (let i = 0; i < 4; i++) ctx.fillRect(-w / 2 + 50, h / 2 - 150 + i * 30, w - 100, 10);
    ctx.restore();
  };
  // rings on top
  page(cur + (cur < to ? 1 : 0), 0, 0, 0, 1);   // the next page underneath
  if (cur < to) {
    const sub = f - Math.floor(f);   // the current page tearing away
    page(cur, sub * 700, -sub * 500, sub * 0.9, 1 - sub);
  } else {
    const lk = pr(ct, (c.start || 0.5) + (c.dur || 2.2), 0.3);
    if (c.caption && lk > 0) { font(800, 42, 'Inter'); ctx.fillStyle = c.captionColor || '#f1c453'; ctx.textAlign = 'center'; ctx.globalAlpha *= lk; if (c.captionPill) { const cw = ctx.measureText(c.caption).width + 56; ctx.save(); ctx.fillStyle = 'rgba(8,11,20,.88)'; rrect(-cw / 2, h / 2 + 22, cw, 70, 35); ctx.fill(); ctx.restore(); } ctx.fillText(c.caption, 0, h / 2 + 70); }
  }
  ctx.fillStyle = '#9aa1ad'; for (const x of [-w / 3, 0, w / 3]) { ctx.beginPath(); ctx.arc(x, -h / 2 + 8, 12, 0, 7); ctx.fill(); }
  ctx.restore();
};
CARDS.calendar.noSlide = true;

// Match clock (idea list): a broadcast-style clock that races from `from` to `to` minutes over `dur` seconds,
// with an optional phase label ("EXTRA TIME") and score; `events: [{min, text}]` pop in as the clock passes them.
CARDS.clock = function (c, ct, cx, cy) {
  const a = eOut(pr(ct, 0, 0.35)), k = ease(pr(ct, 0.3, c.dur || 2.2));
  const m = lerp(c.from ?? 90, c.to ?? 120, k), mm = Math.floor(m), ss = Math.floor((m - mm) * 60);   // ?? so a clock can start at 0'
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.scale(c.scale || 1, c.scale || 1);
  const w = 640, h = 150;
  ctx.fillStyle = '#0d1016'; rrect(-w / 2, -h / 2, w, h, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 3; rrect(-w / 2, -h / 2, w, h, 20); ctx.stroke();
  font(800, 96, 'Mono', '2px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = k < 1 ? '#f4f2ec' : (c.endColor || '#f1c453');
  ctx.fillText(String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0'), 0, 6);
  if (c.phase) {
    const pk = pr(ct, 0.3 + (c.dur || 2.2) * (c.phaseAt || 0.0), 0.3);
    if (pk > 0) { ctx.globalAlpha *= pk; font(800, 26, 'Mono', '5px'); const tw = ctx.measureText(c.phase).width + 40;
      ctx.fillStyle = '#d6283b'; rrect(-tw / 2, h / 2 + 18, tw, 48, 24); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(c.phase, 0, h / 2 + 43); }
  }
  ctx.restore();
  (c.events || []).forEach((e, i) => {
    const ek = pr(m, e.min - 0.6, 0.6);   // pops as the clock reaches it (also when the clock stops exactly on that minute)
    if (ek <= 0) return;
    ctx.save(); ctx.globalAlpha *= Math.min(1, ek * 2) * a;
    const y = cy - 75 * (c.scale || 1) - 60 - i * 70; font(700, 30, 'Inter'); const tw = ctx.measureText(e.text).width + 50;
    ctx.translate(cx, y); ctx.scale(0.8 + 0.2 * eBack(Math.min(1, ek)), 0.8 + 0.2 * eBack(Math.min(1, ek)));
    ctx.fillStyle = 'rgba(244,242,236,0.95)'; rrect(-tw / 2, -28, tw, 56, 28); ctx.fill();
    ctx.fillStyle = '#16181d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.text, 0, 2);
    ctx.restore();
  });
};
CARDS.clock.noSlide = true;

// VHS rewind (idea list): scanlines, tracking noise, colour split and a "◀◀ label" for the first `dur` seconds of a beat.
function vhsRewind(lt, label, dur) {
  const k = 1 - pr(lt, dur * 0.6, dur * 0.4);
  if (k <= 0) return;
  const fx = fullc.getContext('2d');
  fx.clearRect(0, 0, W, H); fx.drawImage(cv, 0, 0);
  ctx.save();
  // horizontal tearing: bands of the frame shifted sideways
  const R = rng(Math.floor(lt * 30) + 7);
  for (let i = 0; i < 16; i++) {
    const y = R() * H, h = 12 + R() * 70, dx = (R() - 0.5) * 220 * k;
    ctx.drawImage(fullc, 0, y, W, h, dx, y, W, h);
  }
  // colour split
  ctx.globalAlpha = 0.35 * k; ctx.globalCompositeOperation = 'lighter';
  ctx.filter = 'sepia(1) hue-rotate(-50deg) saturate(4)'; ctx.drawImage(fullc, 8 * k, 0);
  ctx.filter = 'sepia(1) hue-rotate(150deg) saturate(4)'; ctx.drawImage(fullc, -8 * k, 0);
  ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  // scanlines + tracking noise bar
  ctx.fillStyle = `rgba(0,0,0,${0.22 * k})`; for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, W, 2);
  const by = (lt * 900) % (H + 200) - 100; ctx.fillStyle = `rgba(255,255,255,${0.12 * k})`; ctx.fillRect(0, by, W, 60);
  for (let i = 0; i < 300; i++) { ctx.fillStyle = `rgba(255,255,255,${R() * 0.3 * k})`; ctx.fillRect(R() * W, by + R() * 60, 3, 2); }
  // on-screen display
  const osd = '◀◀ ' + (label || 'REWIND'); ctx.globalAlpha = k; font(800, 110, 'Mono', '6px'); const osdW = ctx.measureText(osd).width; if (osdW > W - 130) font(800, Math.floor(110 * (W - 130) / osdW), 'Mono', '4px');   // a long label shrinks to stay on the page
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff'; ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 8;
  if (Math.floor(lt * 4) % 2 === 0) ctx.fillText(osd, W / 2 + (R() - 0.5) * 16, H * 0.62);
  ctx.restore();
}

// Golden balance scales: two names weighed against each other; the beam tips toward the heavier side.
// left/right: {name, value, color}, tilt (radians, exaggerate small gaps), question
CARDS.scales = function (c, ct, cx, cy) {
  const a = eOut(pr(ct, 0, 0.5)), settle = pr(ct, 0.4, 1.6);
  const dir = c.left.value >= c.right.value ? -1 : 1;   // the heavier pan drops
  const tilt = c.undecided ? (c.tilt != null ? c.tilt : 0.14) * Math.sin(ct * 2.3) * pr(ct, 0.1, 0.5) : dir * (c.tilt != null ? c.tilt : 0.12) * (1 - Math.exp(-settle * 5) * Math.cos(settle * 14));   // undecided: true = it keeps swinging, the viewers decide
  const arm = c.arm || 330, gold = goldGrad(cx - arm, cx + arm);
  ctx.save(); ctx.globalAlpha *= a;
  // pillar and base
  ctx.fillStyle = gold; ctx.fillRect(cx - 10, cy, 20, 380); rrect(cx - 120, cy + 370, 240, 30, 12); ctx.fill();
  ctx.beginPath(); ctx.arc(cx, cy, 22, 0, 7); ctx.fill();
  // beam
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(tilt);
  ctx.fillStyle = gold; rrect(-arm, -9, arm * 2, 18, 9); ctx.fill();
  ctx.restore();
  for (const side of [-1, 1]) {
    const o = side < 0 ? c.left : c.right;
    const px = cx + side * arm * Math.cos(tilt), py = cy + side * arm * Math.sin(tilt), drop = 230;
    ctx.strokeStyle = '#d9b45a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 110, py + drop); ctx.moveTo(px, py); ctx.lineTo(px + 110, py + drop); ctx.stroke();
    ctx.fillStyle = gold; ctx.beginPath(); ctx.ellipse(px, py + drop, 130, 26, 0, 0, Math.PI); ctx.fill();
    ctx.fillRect(px - 130, py + drop - 6, 260, 8);
    // the player's name plate sitting in the pan
    ctx.fillStyle = o.color || '#dc052d'; rrect(px - 100, py + drop - 92, 200, 82, 14); ctx.fill();
    { let fs = 34; font(800, fs, 'Inter'); const nw = ctx.measureText(o.name.toUpperCase()).width; if (nw > 180) font(800, Math.max(16, fs * 180 / nw), 'Inter'); }   // the name always fits the plate
    ctx.fillStyle = /^#|^rgb/.test(o.text || '') ? o.text : '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(o.name.toUpperCase(), px, py + drop - 64);
    { const sub = o.sub != null ? String(o.sub).toUpperCase() : Math.round(o.value * eOut(pr(ct, 0.3, 1.2))).toLocaleString('en-GB') + ' PTS';   // the sub line also shrinks to fit the plate
      font(700, 26, 'Mono', '2px'); const sw = ctx.measureText(sub).width; if (sw > 184) font(700, Math.max(14, 26 * 184 / sw), 'Mono', '1px'); ctx.fillText(sub, px, py + drop - 30); }
  }
  ctx.restore();
};
CARDS.scales.noSlide = true;

// Poll sticker, Instagram style: question + two options with "?" percentages and a tapping finger.
CARDS.poll = function (c, ct, cx, cy) {
  const a = eBack(pr(ct, 0, 0.45)), w = c.w || 760, opts = c.options, h = 150 + opts.length * 120;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(a, a); ctx.rotate(c.rot != null ? c.rot : -0.03);
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
  ctx.fillStyle = '#ffffff'; rrect(-w / 2, -h / 2, w, h, 36); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  font(800, 44, 'Inter', '-1px'); ctx.fillStyle = '#16181d'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(c.question, 0, -h / 2 + 76);
  opts.forEach((o, i) => {
    const y = -h / 2 + 170 + i * 120, fill = eOut(pr(ct, 0.6 + i * 0.25, 0.8)) * (o.fill || 0.5);
    ctx.fillStyle = '#eef0f3'; rrect(-w / 2 + 40, y - 46, w - 80, 92, 46); ctx.fill();
    ctx.save(); rrect(-w / 2 + 40, y - 46, w - 80, 92, 46); ctx.clip();
    ctx.fillStyle = o.color || '#dc052d'; ctx.globalAlpha *= 0.9; ctx.fillRect(-w / 2 + 40, y - 46, (w - 80) * fill, 92); ctx.restore();
    const hx = (o.color || '#dc052d').replace('#', ''), lum = hx.length === 6 ? (0.299 * parseInt(hx.slice(0, 2), 16) + 0.587 * parseInt(hx.slice(2, 4), 16) + 0.114 * parseInt(hx.slice(4, 6), 16)) : 200;
    font(800, 38, 'Inter'); ctx.fillStyle = '#16181d'; ctx.textAlign = 'left'; ctx.fillText(o.label.toUpperCase(), -w / 2 + 80, y + 2);
    if (lum < 120 && fill > 0) {   // the part of the name over a dark bar turns white, so it reads on any club colour
      ctx.save(); ctx.beginPath(); ctx.rect(-w / 2 + 40, y - 46, (w - 80) * fill, 92); ctx.clip(); ctx.fillStyle = '#ffffff'; ctx.fillText(o.label.toUpperCase(), -w / 2 + 80, y + 2); ctx.restore(); }
    ctx.fillStyle = '#16181d';
    ctx.textAlign = 'right'; ctx.fillText(o.pct || '?%', w / 2 - 80, y + 2);
  });
  // tapping finger (simple hand: circle + finger) bobbing over option 1
  const tap = Math.abs(Math.sin(ct * 4)), fx = -w / 2 + 40 + (w - 80) * 0.7, fy = -h / 2 + 170 + 30 + tap * 14;
  ctx.fillStyle = '#f2c9a5'; ctx.strokeStyle = '#16181d'; ctx.lineWidth = 4;
  rrect(fx - 16, fy, 32, 70, 16); ctx.fill(); ctx.stroke();
  rrect(fx - 34, fy + 50, 80, 70, 26); ctx.fill(); ctx.stroke();
  ctx.restore();
};
CARDS.poll.noSlide = true;

// Comment bubbles floating up like a live chat (sample viewer opinions; illustrative, not real comments).
CARDS.comments = function (c, ct, cx, cy) {
  const items = c.items, R = rng(c.seed || 3);
  items.forEach((it, i) => {
    const t0 = (it.t != null ? it.t : 0.2 + i * (c.step || 0.45)), k = ct - t0;
    if (k < 0) return;
    const rise = Math.min(1, k / 0.5), x = cx + (it.x != null ? it.x : (R() - 0.5) * 520), y = (it.y != null ? it.y : cy + 300 - i * 120) - eOut(rise) * 60 - k * 18;
    ctx.save(); ctx.globalAlpha *= Math.min(1, k * 3); ctx.translate(x, y); ctx.scale(0.8 + 0.2 * eBack(rise), 0.8 + 0.2 * eBack(rise));
    font(700, 34, 'Inter'); const tw = ctx.measureText(it.text).width + 110;
    ctx.fillStyle = 'rgba(255,255,255,0.96)'; rrect(-tw / 2, -40, tw, 80, 40); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-tw / 2 + 40, 36); ctx.lineTo(-tw / 2 + 30, 60); ctx.lineTo(-tw / 2 + 64, 38); ctx.fill();
    ctx.fillStyle = it.color || '#dc052d'; ctx.beginPath(); ctx.arc(-tw / 2 + 42, 0, 22, 0, 7); ctx.fill();
    ctx.fillStyle = '#16181d'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(it.text, -tw / 2 + 78, 2);
    ctx.restore();
  });
};
CARDS.comments.noSlide = true;

// Like pledge ("if this comment gets 30 likes we sign him"): the comment as it was written, a heart counter that counts up to `likes`, a bar of `goal` segments that
// fills (heart-red) and stops short, a red "N SHORT" pill, then a stamp with the outcome beside the count. Built for videos/city-part-5 (a fan's comment got a loan, not a signing).
// {type: "pledge", handle, text, likes: 19, goal: 30, likeAt|likeT (count starts), dur, shortAt|shortT, resultAt|resultT, result: "6-MONTH LOAN", resultColor, resultSize, title, w, dx}
CARDS.pledge = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.45)); if (k <= 0) return;
  const w = c.w || 900, goal = c.goal || 30, likes = c.likes || 19, lT = c.likeT != null ? c.likeT : 0.9, dur = c.dur || 1.4, done = ct >= lT + dur;
  const cnt = Math.round(likes * ease(pr(ct, lT, dur))), sT = c.shortT != null ? c.shortT : lT + dur + 0.3, rT = c.resultT != null ? c.resultT : sT + 0.9;
  const ch = 230, ph = 270, gap = 18, h = ch + gap + ph, y0 = -h / 2;
  ctx.save(); ctx.translate(cx + (c.dx || 0), cy + (1 - Math.min(1, k)) * 70); ctx.scale(k, k); ctx.rotate(-0.012);
  // the comment
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14; ctx.fillStyle = '#ffffff'; rrect(-w / 2, y0, w, ch, 32); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.fillStyle = c.avatar || '#3FE0C5'; ctx.beginPath(); ctx.arc(-w / 2 + 78, y0 + 70, 42, 0, 7); ctx.fill();
  font(900, 44, 'Inter'); ctx.fillStyle = '#06201c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(c.handle || '?').charAt(0).toUpperCase(), -w / 2 + 78, y0 + 74);
  font(800, 32, 'Inter'); ctx.fillStyle = '#16181d'; ctx.textAlign = 'left'; if (c.handle) ctx.fillText('@' + c.handle, -w / 2 + 144, y0 + 54);
  font(600, 40, 'Inter'); ctx.fillStyle = '#16181d';
  { const words = String(c.text || '').split(' '), lines = []; let cur = ''; for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; if (ctx.measureText(t).width > w - 190 && cur) { lines.push(cur); cur = wd; } else cur = t; } lines.push(cur);
    lines.forEach((l, i) => ctx.fillText(l, -w / 2 + 144, y0 + 108 + i * 48)); }
  // the heart and its count on the comment
  const hx = w / 2 - 150, hy = y0 + ch - 40, hs = 17 * (1 + (cnt > 0 && !done ? 0.12 * Math.abs(Math.sin(ct * 14)) : 0));
  ctx.fillStyle = cnt > 0 ? '#ff4d6a' : '#b8bcc4'; ctx.beginPath(); ctx.moveTo(hx, hy + hs * 0.9); ctx.bezierCurveTo(hx - hs * 1.5, hy - hs * 0.3, hx - hs * 0.6, hy - hs * 1.2, hx, hy - hs * 0.4); ctx.bezierCurveTo(hx + hs * 0.6, hy - hs * 1.2, hx + hs * 1.5, hy - hs * 0.3, hx, hy + hs * 0.9); ctx.fill();
  font(800, 34, 'Inter'); ctx.fillStyle = '#16181d'; ctx.textAlign = 'left'; ctx.fillText(String(cnt), hx + 38, hy + 2);
  // the target panel
  const py = y0 + ch + gap, pk = pr(ct, 0.25, 0.4); ctx.save(); ctx.globalAlpha *= pk; ctx.translate(0, (1 - pk) * 30);
  ctx.fillStyle = 'rgba(8,10,15,0.86)'; rrect(-w / 2, py, w, ph, 28); ctx.fill();
  font(700, 22, 'Mono', '5px'); ctx.fillStyle = '#c9ced6'; ctx.textAlign = 'left'; ctx.fillText((c.title || 'LIKES').toUpperCase(), -w / 2 + 50, py + 36);
  const bx = -w / 2 + 50, bw = w - 100, sw = bw / goal, by = py + 122;
  for (let i = 0; i < goal; i++) { ctx.fillStyle = i < cnt ? '#ff4d6a' : 'rgba(255,255,255,0.12)'; rrect(bx + i * sw + 2, by - 28, sw - 4, 56, 6); ctx.fill(); }
  ctx.fillStyle = '#e9b949'; ctx.fillRect(bx + bw + 2, by - 54, 5, 108); ctx.beginPath(); ctx.moveTo(bx + bw + 7, by - 54); ctx.lineTo(bx + bw + 7 + 40, by - 40); ctx.lineTo(bx + bw + 7, by - 26); ctx.fill();
  font(800, 28, 'Inter'); ctx.fillStyle = '#e9b949'; ctx.textAlign = 'center'; ctx.fillText(String(goal), bx + bw - 14, by - 60);
  // the count, bottom left (the outcome stamp takes the bottom right)
  font(900, 88, 'Inter', '-2px'); ctx.fillStyle = done ? '#ff4d6a' : '#ffffff'; ctx.textAlign = 'left'; const cs = String(cnt); ctx.fillText(cs, bx, py + 216);
  const cw = ctx.measureText(cs).width; font(800, 56, 'Inter'); ctx.fillStyle = '#c9ced6'; ctx.fillText('/ ' + goal, bx + Math.max(cw, 110) + 14, py + 220);
  ctx.restore();
  // "N short" pill above the end of the filled bar
  if (ct >= sT) { const sk = eBack(pr(ct, sT, 0.3)), pu = 1 + 0.06 * Math.sin(ct * 8), txt = (goal - likes) + ' SHORT'; ctx.save(); ctx.translate(Math.min(bx + (likes + (goal - likes) / 2) * sw, bx + bw - 150), py + 122 - 80); ctx.scale(sk * pu, sk * pu);
    font(900, 38, 'Inter'); const tw = ctx.measureText(txt).width + 40; ctx.fillStyle = '#d6283b'; rrect(-tw / 2, -28, tw, 56, 14); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(txt, 0, 3); ctx.restore(); }
  // the outcome stamp, bottom right of the panel
  if (c.result && ct >= rT) { const q = pr(ct, rT, 0.22), sc = 1 + 1.4 * (1 - eOut(q)), shake = ct - rT < 0.4 ? Math.sin(ct * 90) * 9 * (1 - (ct - rT) / 0.4) : 0, col = c.resultColor || '#1f9d55';
    ctx.save(); ctx.globalAlpha *= Math.min(1, q * 3); ctx.translate(w / 2 - 300 + shake, py + 212); ctx.rotate(-0.07); ctx.scale(sc, sc); font(900, c.resultSize || 60, 'Inter', '2px'); const tw = ctx.measureText(c.result).width + 60;
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 24; ctx.fillStyle = '#0b0d12'; rrect(-tw / 2, -46, tw, 92, 18); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
    ctx.lineWidth = 8; ctx.strokeStyle = col; rrect(-tw / 2, -46, tw, 92, 18); ctx.stroke(); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.result, 0, 4); ctx.restore(); }
  ctx.restore();
};
CARDS.pledge.noSlide = true;

// Radial speed lines (hero intro, big moments). Beat key: "speedlines": [{t|at, dur}]
// ---- "What if" simulation kit (built for videos/bruno-whatif) ----
// Player dissolve: a player with "vanishAt" (or vanishDelay) glitches, then breaks into pixel blocks that drift up and fade;
// "appearAt" (appearDelay) plays it backwards (he builds back up). vanishDur (default 1.3s), pixelColor (tint of the flying blocks).
let pxCan = null;
function pixelK(p, lt) {   // 0 = whole player, 1 = fully gone; null = no effect
  const D = p.vanishDur || 1.3;
  if (p.appearDelay != null) { if (lt < p.appearDelay) return 1; const r = (lt - p.appearDelay) / D; return r >= 1 ? null : 1 - r; }
  if (p.vanishDelay != null && lt >= p.vanishDelay) return Math.min(1, (lt - p.vanishDelay) / D);
  return null;
}
function drawPixelPlayer(x, y, u, p, t, walk, alpha, k) {
  if (k >= 1) return;
  if (!pxCan) { pxCan = document.createElement('canvas'); pxCan.width = W; pxCan.height = H; }
  const px = pxCan.getContext('2d'); px.setTransform(1, 0, 0, 1, 0, 0); px.globalAlpha = 1; px.clearRect(0, 0, W, H);
  const keep = ctx; ctx = px; ctx.save(); drawPlayer(x, y, u, p, t, walk, alpha); ctx.restore(); ctx = keep;
  const x0 = Math.max(0, Math.floor(x - u * 0.75)), x1 = Math.min(W, Math.ceil(x + u * 0.75));
  const y0 = Math.max(0, Math.floor(y - u * 1.45)), y1 = Math.min(H, Math.ceil(y + u * 0.08));
  if (x1 <= x0 || y1 <= y0) return;
  const g = clamp(1 - k / 0.25, 0, 1);   // glitch phase: RGB split and torn slices before he breaks up
  const R = rng(Math.floor(t * 24) * 13 + 5);
  if (k < 0.22 && !p.noGlitch) {
    ctx.save();
    const sl = Math.max(6, Math.round(u * 0.05));
    for (let yy = y0; yy < y1; yy += sl) { const dx = R() < 0.35 ? (R() - 0.5) * u * 0.35 * (1 - g * 0.5) : 0; ctx.drawImage(pxCan, x0, yy, x1 - x0, sl, x0 + dx, yy, x1 - x0, sl); }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.45;
    ctx.filter = 'sepia(1) hue-rotate(-50deg) saturate(5)'; ctx.drawImage(pxCan, x0, y0, x1 - x0, y1 - y0, x0 + u * 0.04, y0, x1 - x0, y1 - y0);
    ctx.filter = 'sepia(1) hue-rotate(140deg) saturate(5)'; ctx.drawImage(pxCan, x0, y0, x1 - x0, y1 - y0, x0 - u * 0.04, y0, x1 - x0, y1 - y0);
    ctx.restore();
    return;
  }
  const img = px.getImageData(x0, y0, x1 - x0, y1 - y0).data, iw = x1 - x0;
  const bs = Math.max(6, Math.round(u * 0.045)), tint = p.pixelColor || S.accent || '#3FE0C5';
  ctx.save();
  for (let by = y0, j = 0; by < y1; by += bs, j++) for (let bx = x0, i = 0; bx < x1; bx += bs, i++) {
    const cxp = Math.min(iw - 1, bx - x0 + (bs >> 1)), cyp = Math.min(y1 - y0 - 1, by - y0 + (bs >> 1));
    if (img[(cyp * iw + cxp) * 4 + 3] < 40) continue;
    const h = webHash(i, j), h2 = webHash(j + 7, i + 3), h3 = webHash(i + 11, j + 17);
    const hf = (by - y0) / (y1 - y0), st = 0.22 + 0.33 * (p.pixelFrom === 'top' ? hf : 1 - hf) + 0.25 * h;   // feet go first, the head last (pixelFrom: 'top' = head first)
    const q = clamp((k - st) / 0.28, 0, 1);
    if (q >= 1) continue;
    const dx = (h2 - 0.5) * u * 0.9 * q, dy = -u * (0.4 + h3 * 0.9) * q * q, s = bs * (1 - 0.4 * q);
    ctx.globalAlpha = 1 - q;
    ctx.drawImage(pxCan, bx, by, bs, bs, bx + dx, by + dy, s, s);
    if (q > 0) { ctx.globalAlpha = (1 - q) * Math.min(1, q * 3) * 0.85; ctx.fillStyle = tint; ctx.fillRect(bx + dx, by + dy, s, s); }
  }
  ctx.restore();
}

// Screen glitch (beat "glitch": [{at|t, dur, amount}]): torn slices, colour split and blocky noise over the whole frame.
function drawGlitch(b, lt) {
  for (const gl of b.glitch || []) {
    const r = lt - (gl.t || 0), d = gl.dur || 0.45;
    if (r < 0 || r > d) continue;
    const k = Math.sin(Math.PI * r / d) * (gl.amount || 1), fx = fullc.getContext('2d');
    fx.clearRect(0, 0, W, H); fx.drawImage(cv, 0, 0);
    const R = rng(Math.floor(lt * 40) + 3);
    ctx.save();
    for (let i = 0; i < 14; i++) { const y = R() * H, h = 10 + R() * 90, dx = (R() - 0.5) * 260 * k; ctx.drawImage(fullc, 0, y, W, h, dx, y, W, h); }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4 * k;
    ctx.filter = 'sepia(1) hue-rotate(-50deg) saturate(5)'; ctx.drawImage(fullc, 14 * k, 0);
    ctx.filter = 'sepia(1) hue-rotate(140deg) saturate(5)'; ctx.drawImage(fullc, -14 * k, 0);
    ctx.filter = 'none'; ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 26; i++) { ctx.globalAlpha = 0.5 * k * R(); ctx.fillStyle = R() < 0.5 ? (S.accent || '#3FE0C5') : '#ffffff'; ctx.fillRect(R() * W, R() * H, 20 + R() * 160, 8 + R() * 30); }
    ctx.restore();
  }
}

// Simulation HUD: corner brackets, a blinking "● SIMULATION" tag and a run counter with a progress bar.
// label, sub, runs (10000), countT|countAt + dur (counting), y (readout), color
CARDS.simhud = function (c, ct, cx, cy) {
  const a = eOut(pr(ct, 0, 0.3)), col = c.color || S.accent || '#3FE0C5', m = 46, L = 90;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.lineCap = 'square';
  const top = c.top || Math.max(470, (S.hlBottom || 400) + 50), bot = c.bottom || H - 150;   // brackets start under the headline
  for (const [x, y, sx, sy] of [[m, top, 1, 1], [W - m, top, -1, 1], [m, bot, 1, -1], [W - m, bot, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(x, y + sy * L); ctx.lineTo(x, y); ctx.lineTo(x + sx * L, y); ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(0,0,0,0.05)'; for (let y = top; y < bot; y += 6) ctx.fillRect(m, y, W - 2 * m, 2);   // faint scanlines
  // the label sits bottom-left, the run counter bottom-right, so nothing fights the headline or the cards
  const runs = c.runs || 10000, c0 = c.countT != null ? c.countT : 0.1, k = c.dur === 0 ? 1 : Math.pow(pr(ct, c0, c.dur || 2.2), 1.6);
  const n = Math.round(runs * k), y = c.counter === false ? bot - 38 : Math.min(c.y || bot - 75, bot - 75);   // always inside the corner brackets (user: the brackets ran through SIM and the counter)
  if (c.plate) { ctx.fillStyle = 'rgba(8,11,20,.84)'; rrect(m + 6, y - 70, W - 2 * m - 12, 124, 20); ctx.fill(); }   // a dark plate for busy 3D backgrounds
  font(800, 30, 'Mono', '5px'); ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  if (Math.floor(ct * 2.5) % 2 === 0) { ctx.fillStyle = '#ff3b4e'; ctx.beginPath(); ctx.arc(m + 42, y, 10, 0, 7); ctx.fill(); }
  ctx.fillStyle = col; ctx.fillText(c.label || 'SIM', m + 62, y + 2);
  if (c.counter === false) {   // one simulated match (the official season, played once): just the SIM tag and the line beside it, low in the corner
    if (c.sub) { const sx = m + 62 + ctx.measureText(c.label || 'SIM').width + 22; font(600, 22, 'Mono', '3px'); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillText(c.sub.toUpperCase(), sx, y + 2); }
    ctx.restore(); return;
  }
  if (c.sub) { font(600, 22, 'Mono', '3px'); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillText(c.sub.toUpperCase(), m + 30, y - 42); }
  font(800, 34, 'Mono', '3px'); ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
  ctx.fillText('RUN ' + n.toLocaleString('en-GB').padStart(6, '0') + ' / ' + runs.toLocaleString('en-GB'), W - m - 30, y);
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; rrect(m + 30, y + 30, W - 2 * m - 60, 10, 5); ctx.fill();
  ctx.fillStyle = col; rrect(m + 30, y + 30, (W - 2 * m - 60) * k, 10, 5); ctx.fill();
  ctx.restore();
};
CARDS.simhud.noSlide = true;

// Simulation histogram: a finishing-position bar chart that builds up live while a run counter spins.
// dist: {position: percent}, positions [from, to] (default 1–20), zone: {from, to, label, color} (e.g. the Champions League places),
// real: real finishing position (white pin), runs, countT|countAt + dur, stamp: {text, sub} + stampT|stampAt (big % pops over the zone), title, w, h
CARDS.simrun = function (c, ct, cx, cy) {
  const w = c.w || 940, h = c.h || 430, [p0, p1] = c.positions || [1, 20], n = p1 - p0 + 1, bw = w / n;
  const a = eOut(pr(ct, 0, 0.35)), c0 = c.countT != null ? c.countT : 0.2, dur = c.dur || 2.4;
  const f = c.dur === 0 ? 1 : ease(pr(ct, c0, dur)), runs = c.runs || 10000;
  const vals = []; for (let q = p0; q <= p1; q++) vals.push(+(c.dist[q] || 0));
  const mx = Math.max(...vals), x0 = cx - w / 2, base = cy + h / 2;
  ctx.save(); ctx.globalAlpha *= a;
  const pz = 1 + Math.min(0.1, 0.018 * ct); ctx.translate(cx, cy); ctx.scale(pz, pz); ctx.translate(-cx, -cy);   // slow push-in, so the settled chart never sits still
  ctx.fillStyle = 'rgba(8,10,15,0.78)'; rrect(x0 - 40, cy - h / 2 - 150, w + 80, h + 260, 30); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; ctx.stroke();
  font(700, 26, 'Mono', '4px'); ctx.fillStyle = '#9aa1ad'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText((c.title || 'Where United finish').toUpperCase(), x0, cy - h / 2 - 98);
  font(900, 52, 'Mono', '0px'); ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
  ctx.fillText(Math.round(runs * f).toLocaleString('en-GB'), x0 + w, cy - h / 2 - 90);
  font(600, 20, 'Mono', '3px'); ctx.fillStyle = '#9aa1ad'; ctx.fillText('SIMULATIONS', x0 + w, cy - h / 2 - 60);
  const zone = c.zone, zc = (zone && zone.color) || '#2ecc71';
  if (zone) {
    const zx = x0 + (zone.from - p0) * bw, zw = (zone.to - zone.from + 1) * bw;
    ctx.fillStyle = rgba(zc, 0.13); ctx.fillRect(zx, cy - h / 2 - 20, zw, h + 20);
    ctx.strokeStyle = rgba(zc, 0.7); ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeRect(zx, cy - h / 2 - 20, zw, h + 20); ctx.setLineDash([]);
    font(800, 20, 'Mono', '2px'); ctx.fillStyle = zc; ctx.textAlign = 'center'; ctx.fillText((zone.label || 'TOP 4').toUpperCase(), zx + zw / 2, cy - h / 2 - 30);
  }
  vals.forEach((v, j) => {
    const q = p0 + j, noise = (webHash(j, Math.floor(ct * 14)) - 0.5) * 0.5 * mx * (1 - f) * (f > 0 ? 1 : 0);
    const shown = Math.max(0, f > 0 ? v + noise : 0), bh = (h - 30) * shown / mx * Math.min(1, f * 4);
    const inZ = zone && q >= zone.from && q <= zone.to;
    const col = inZ ? zc : (v === mx ? (c.peakColor || '#ff4d5e') : '#5d6676');
    ctx.fillStyle = col; rrect(x0 + j * bw + bw * 0.14, base - bh, bw * 0.72, Math.max(0, bh), 6); ctx.fill();
    font(700, 22, 'Mono'); ctx.fillStyle = q === c.real ? '#fff' : '#7d8594'; ctx.textAlign = 'center';
    ctx.fillText(String(q), x0 + j * bw + bw / 2, base + 34);
    if (f > 0.85 && v >= (c.minLabel != null ? c.minLabel : 5)) {
      ctx.globalAlpha = a * pr(f, 0.85, 0.15); font(800, 22, 'Inter'); ctx.fillStyle = '#fff';
      ctx.fillText(Math.round(v) + '%', x0 + j * bw + bw / 2, base - bh - 12); ctx.globalAlpha = a;
    }
  });
  font(600, 18, 'Mono', '3px'); ctx.fillStyle = '#7d8594'; ctx.textAlign = 'center'; ctx.fillText('FINISHING POSITION', cx, base + 70);
  if (c.real != null && c.real >= p0 && c.real <= p1) {   // the real finish: a white pin
    const rx = x0 + (c.real - p0 + 0.5) * bw;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(rx - 12, base + 46); ctx.lineTo(rx + 12, base + 46); ctx.lineTo(rx, base + 58); ctx.fill();
    font(800, 18, 'Mono', '2px'); ctx.fillText(c.realLabel || 'REAL', rx, base + 98);
  }
  const sT = c.stampT;
  if (c.stamp && sT != null && ct >= sT) {
    const k = eBack(pr(ct, sT, 0.35)), sx = c.stamp.pos != null ? x0 + (c.stamp.pos - p0 + 0.5) * bw : zone ? x0 + ((zone.from + zone.to) / 2 - p0 + 0.5) * bw : cx, sy = c.stamp.pos != null ? cy - h / 2 + 90 : cy - h * 0.12;
    ctx.save(); ctx.translate(Math.max(x0 + 120, Math.min(x0 + w - 120, sx)), sy); ctx.scale(k, k); ctx.rotate(-0.06);
    font(900, c.stampSize || 120, 'Inter', '-3px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 14; ctx.strokeStyle = '#0b0d12'; ctx.strokeText(c.stamp.text, 0, 0); ctx.fillStyle = c.stamp.color || zc; ctx.fillText(c.stamp.text, 0, 0);
    if (c.stamp.sub) { font(800, 24, 'Mono', '3px'); const tw = ctx.measureText(c.stamp.sub.toUpperCase()).width + 34;
      ctx.fillStyle = '#0b0d12'; rrect(-tw / 2, 58, tw, 44, 22); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(c.stamp.sub.toUpperCase(), 0, 81); }
    ctx.restore();
  }
  ctx.restore();
};
CARDS.simrun.noSlide = true;

// Odds grid: 100 squares (10×10) tile in; on litT|litAt the first `lit` squares (scattered) glow green one by one and the rest go dull.
// n (100), cols (10), lit, litStep (seconds per square, default 0.14; use 0.016 when lit is 90+), color, offColor, cell, title, label ("{n} in 100"),
// extra: {n, color, t|at, label} = on its word the last `n` of the lit squares turn a second colour one by one ("your keeper adds 8") and a pill says what they are.
CARDS.odds = function (c, ct, cx, cy) {
  const N = c.n || 100, cols = c.cols || 10, rows = Math.ceil(N / cols), cell = c.cell || 66, gap = 10, gw = cols * cell + (cols - 1) * gap;
  const lit = c.lit || 0, lT = c.litT != null ? c.litT : 0.9, st = c.litStep || 0.14, col = c.color || '#2ecc71', off = c.offColor || '#c23a48';
  const X = c.extra || null, xN = X ? Math.min(lit, X.n || 0) : 0, xT = X ? (X.t != null ? X.t : lT + lit * st + 0.7) : 0, xCol = X ? X.color || '#e9b949' : '#e9b949', xSt = 0.12;
  const order = Array.from({ length: N }, (_, i) => i).sort((p, q) => webHash(p, 3) - webHash(q, 3)), litSet = new Map(order.slice(0, lit).map((v, k) => [v, k])), xSet = new Map(order.slice(lit - xN, lit).map((v, k) => [v, k]));
  const x0 = cx - gw / 2, y0 = cy - (rows * cell + (rows - 1) * gap) / 2;
  ctx.save();
  const pz = 1 + Math.min(0.08, 0.016 * ct); ctx.translate(cx, cy); ctx.scale(pz, pz); ctx.translate(-cx, -cy);
  if (c.title) { font(800, 30, 'Mono', '4px'); ctx.fillStyle = '#e8e8ea'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.globalAlpha *= eOut(pr(ct, 0, 0.3)); ctx.fillText(c.title.toUpperCase(), cx, y0 - 40); ctx.globalAlpha = 1; }
  for (let i = 0; i < N; i++) {
    const r = Math.floor(i / cols), q = i % cols, x = x0 + q * (cell + gap), y = y0 + r * (cell + gap);
    const ik = eBack(pr(ct, 0.05 + (r + q) * 0.035, 0.3)); if (ik <= 0) continue;
    let fill = '#3a404c', glow = 0, s = ik;
    if (litSet.has(i)) {
      const k = pr(ct, lT + litSet.get(i) * st, 0.25);
      if (k > 0) { fill = col; glow = k; s = ik * (1 + 0.25 * Math.sin(Math.PI * Math.min(1, k))); }
      if (xSet.has(i)) { const xk = pr(ct, xT + xSet.get(i) * xSt, 0.25); if (xk > 0) { fill = xCol; glow = 1; s = ik * (1 + 0.3 * Math.sin(Math.PI * Math.min(1, xk))); } }
    } else {
      const k = pr(ct, lT + lit * st + 0.1, 0.4);
      if (k > 0) fill = k >= 1 ? rgba(off, 0.55) : `rgba(${hex(off).join(',')},${0.55 * k})`;
      if (k > 0 && k < 1) { ctx.fillStyle = '#3a404c'; rrect(x, y, cell, cell, 10); ctx.fill(); }
    }
    ctx.save(); ctx.translate(x + cell / 2, y + cell / 2); ctx.scale(s, s);
    if (glow) { ctx.shadowColor = fill; ctx.shadowBlur = 30 * glow; }
    ctx.fillStyle = fill; rrect(-cell / 2, -cell / 2, cell, cell, 10); ctx.fill(); ctx.restore();
  }
  const done = Math.min(lit, Math.max(0, Math.ceil((ct - lT) / st))), xd = X && ct >= xT;
  if (ct >= lT) {
    const pk = eBack(pr(ct, lT, 0.3)), ly = y0 + rows * (cell + gap) + 90;
    ctx.save(); ctx.translate(cx, ly); ctx.scale(pk, pk);
    font(900, 96, 'Inter', '-2px'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = xd ? xCol : col;
    ctx.fillText((c.label || '{n} in 100').replace('{n}', done), 0, 0); ctx.restore();
    if (X && X.label && xd) {   // a pill under the number: what the recoloured squares are
      const ek = eBack(pr(ct, xT, 0.3)); font(800, 30, 'Mono', '2px'); const tw = ctx.measureText(X.label.toUpperCase()).width + 48;
      ctx.save(); ctx.translate(cx, ly + 62); ctx.scale(ek, ek); ctx.fillStyle = xCol; rrect(-tw / 2, -26, tw, 52, 26); ctx.fill(); ctx.fillStyle = '#14110a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(X.label.toUpperCase(), 0, 2); ctx.restore();
    }
  }
  ctx.restore();
};
CARDS.odds.noSlide = true;

// Substitution board: the fourth official's LED board rises; the red OUT number and the green IN number light up (in on swapT|swapAt).
// out: {num, name}, in: {num, name}, w
CARDS.subboard = function (c, ct, cx, cy) {
  const k = eBack(pr(ct, 0, 0.5)), w = c.w || 620, h = 460, sw = c.swapT != null ? c.swapT : (typeof c.swapAt === 'number' ? c.swapAt : 0.9);
  if (k <= 0) return;
  ctx.save(); ctx.translate(cx, cy + (1 - k) * 700); ctx.rotate(Math.sin(ct * 1.7) * 0.012);
  ctx.fillStyle = '#20242c'; ctx.fillRect(-28, h / 2 - 10, 56, 190);   // handle
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 40; ctx.fillStyle = '#16191f'; rrect(-w / 2, -h / 2, w, h, 26); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 6; ctx.stroke();
  const led = (txt, x, y, size, col, on) => {   // bright text with a dark dot-matrix grid over it
    font(900, size, 'Mono', '0px'); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = rgba(col, 0.08); ctx.fillText('88', x, y);
    if (!on) return;
    ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 26; ctx.fillStyle = col; ctx.fillText(txt, x, y); ctx.restore();
  };
  const rows = [[c.out, '#ff3b3b', -h / 4, 0.45, '▼'], [c.in, '#35e06a', h / 4, sw, '▲']];
  for (const [r, col, y, t0, arrow] of rows) {
    const on = ct >= t0 && !(ct < t0 + 0.3 && Math.floor(ct * 20) % 2);
    led(String(r.num), -w / 2 + 150, y, 170, col, on);
    if (on) { font(900, 60, 'Mono'); ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.fillText(arrow, -w / 2 + 290, y); }
    if (on && r.name) { font(800, 40, 'Inter', '2px'); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(r.name.toUpperCase(), -w / 2 + 340, y); }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; for (let x = -w / 2 + 20; x < w / 2 - 20; x += 9) ctx.fillRect(x, -h / 2 + 20, 3, h - 40);
  for (let y = -h / 2 + 20; y < h / 2 - 20; y += 9) ctx.fillRect(-w / 2 + 20, y, w - 40, 3);
  ctx.fillStyle = '#2a2f38'; ctx.fillRect(-w / 2 + 30, -2, w - 60, 4);
  ctx.restore();
};
CARDS.subboard.noSlide = true;


// Crown (built for videos/yamal-messi-19): a gold crown drops onto a player's head (anchor = index in players) with a bounce, sparkles and a shake,
// then can move: items: [{to: index, at|t}] flies it to another player's head; {to: "both", at|t} makes it hover and swing between players 0 and 1
// (the debate is open). size (x his head width), color.
function crownAt(c, idx) {
  const a = S.anchors && S.anchors[idx], p = S.cur && S.cur.playersArr && S.cur.playersArr[idx];
  if (!a) return null;
  const lift = p && p.label ? (p.tag != null ? 1.55 : 1.1) + 0.14 : p && p.tag != null ? 1.5 : 0.99;   // sit above his name label / number, never on it
  return { x: a.x, y: a.y - a.u * lift, s: a.u * 0.27 };
}
CARDS.crown = function (c, ct, cx, cy) {
  const base = crownAt(c, c.on || 0); if (!base) return;
  let pos = { ...base }, rot = 0, glow = 0;
  const drop = pr(ct, 0, 0.45);
  if (drop < 1) { pos.y -= (1 - eBack(drop)) * 520; rot = (1 - drop) * 0.6; }
  const land = ct - 0.45; if (land >= 0 && land < 0.6) glow = 1 - land / 0.6;
  for (const m of c.items || []) {
    if (m.t == null || ct < m.t) continue;
    const k = ease(pr(ct, m.t, 0.7));
    let tgt;
    if (m.to === 'both') {
      const A = crownAt(c, 0), B = crownAt(c, 1); if (!A || !B) continue;
      const sw = Math.sin((ct - m.t) * 2.4);
      tgt = { x: (A.x + B.x) / 2 + sw * (B.x - A.x) * 0.22, y: Math.min(A.y, B.y) - 130 + Math.abs(sw) * 25, s: (A.s + B.s) / 2 };
      rot = lerp(rot, sw * 0.28, k);
    } else tgt = crownAt(c, m.to);
    if (!tgt) continue;
    const arc = Math.sin(Math.PI * k) * 160;
    pos = { x: lerp(pos.x, tgt.x, k), y: lerp(pos.y, tgt.y, k) - arc, s: lerp(pos.s, tgt.s, k) };
    if (m.to !== 'both' && k >= 1 && ct - m.t < 1.3) glow = Math.max(glow, 1 - (ct - m.t - 0.7) / 0.6);
  }
  const s = pos.s * (c.size || 1), col = c.color || '#f1c453';
  ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(rot + Math.sin(ct * 2) * 0.03);
  if (glow > 0) {   // a burst of light and sparkles when it lands
    const g = ctx.createRadialGradient(0, -s * 0.3, 0, 0, -s * 0.3, s * 3);
    g.addColorStop(0, `rgba(255,236,170,${0.75 * glow})`); g.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = g; ctx.fillRect(-s * 3, -s * 3.3, s * 6, s * 6);
    for (let i = 0; i < 10; i++) { const an = i / 10 * 6.28, r = s * (1.1 + (1 - glow) * 1.4); ctx.fillStyle = `rgba(255,245,200,${glow})`; ctx.beginPath(); ctx.arc(Math.cos(an) * r, -s * 0.3 + Math.sin(an) * r, s * 0.06, 0, 7); ctx.fill(); }
  }
  const gr = ctx.createLinearGradient(0, -s, 0, 0); gr.addColorStop(0, '#fff2b8'); gr.addColorStop(0.45, col); gr.addColorStop(1, '#9a6a12');
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = s * 0.3; ctx.shadowOffsetY = s * 0.08;
  ctx.fillStyle = gr; ctx.beginPath();
  ctx.moveTo(-s * 0.62, 0); ctx.lineTo(-s * 0.7, -s * 0.78); ctx.lineTo(-s * 0.36, -s * 0.42); ctx.lineTo(0, -s * 0.95); ctx.lineTo(s * 0.36, -s * 0.42); ctx.lineTo(s * 0.7, -s * 0.78); ctx.lineTo(s * 0.62, 0); ctx.closePath(); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.fillStyle = '#b8862a'; ctx.fillRect(-s * 0.64, -s * 0.16, s * 1.28, s * 0.18);
  for (const [jx, jc] of [[-0.36, '#d6283b'], [0, '#2b6fe0'], [0.36, '#d6283b']]) { ctx.fillStyle = jc; ctx.beginPath(); ctx.arc(jx * s, -s * 0.07, s * 0.07, 0, 7); ctx.fill(); }
  for (const tx of [-0.7, 0, 0.7]) { ctx.fillStyle = '#fff2b8'; ctx.beginPath(); ctx.arc(tx * s, tx === 0 ? -s * 0.98 : -s * 0.8, s * 0.07, 0, 7); ctx.fill(); }
  ctx.restore();
};
CARDS.crown.noSlide = true;

// Seesaw scoreline (built for videos/yamal-messi-19): a back-and-forth match told goal by goal. Each goal pops in as a chip on its team's side
// (left/right column) with the minute, scorer and new score, joined to the last one by a zig-zag line, so "they led, he levelled" reads at a glance.
// {title, left: {name, color, text}, right: {...}, items: [{side: "left"|"right", min, who, score, at|t}], w, rowH}
CARDS.seesaw = function (c, ct, cx, cy) {
  const w = c.w || 900, rh = c.rowH || 112, items = c.items || [], n = items.length, h = 150 + n * rh;
  const k = eOut(pr(ct, 0, 0.35)); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(cx, cy - h / 2);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.fillStyle = 'rgba(8,10,15,0.86)'; rrect(-w / 2, 0, w, h, 28); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (c.title) { font(600, 24, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.fillText(c.title.toUpperCase(), 0, 42); }
  const colX = { left: -w * 0.25, right: w * 0.25 };
  for (const sd of ['left', 'right']) { const t = c[sd] || {}; font(800, 26, 'Inter', '2px'); ctx.fillStyle = t.color || '#fff'; ctx.fillText((t.name || '').toUpperCase(), colX[sd], 92); }
  ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(-1, 76, 2, h - 96);
  let prev = null;
  items.forEach((it, i) => {
    const t0 = it.t != null ? it.t : 0.3 + i * 0.5, a = pr(ct, t0, 0.3); if (a <= 0) return;
    const x = colX[it.side] || 0, y = 150 + i * rh + rh / 2 - 10, team = c[it.side] || {}, col = team.color || '#fff';
    if (prev) { const lk = ease(pr(ct, t0, 0.25)); ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(prev[0], prev[1] + 34); ctx.lineTo(lerp(prev[0], x, lk), lerp(prev[1] + 34, y - 34, lk)); ctx.stroke(); ctx.setLineDash([]); }
    const sc = eBack(a), cw = w * 0.42, ch = rh - 26;
    ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.fillStyle = col; rrect(-cw / 2, -ch / 2, cw, ch, 18); ctx.fill();
    ctx.fillStyle = team.text || '#111'; font(700, 22, 'Mono', '1px'); ctx.textAlign = 'left'; ctx.fillText(String(it.min || ''), -cw / 2 + 18, -ch / 2 + 24);
    font(800, 26, 'Inter'); ctx.fillText(String(it.who || ''), -cw / 2 + 18, ch / 2 - 22);
    font(900, 44, 'Inter', '-1px'); ctx.textAlign = 'right'; ctx.fillText(String(it.score || ''), cw / 2 - 18, 2);
    ctx.restore();
    prev = [x, y];
  });
  ctx.restore();
};
CARDS.seesaw.noSlide = true;

// League-table climb (backlog item, built for videos/city-part-3): a table window whose rows re-order step by step. The focus club's row is gold and
// slides up (or down) while the others shift and the points tick; a chip counts the places gained since the first step.
// steps: [{t|at, rows: [[pos, name, pts], ...], label}] (the first step is the starting table), focus (club name), show (rows), zones: [{from, to, color}],
// colors: {name: colour}, title, w, rowH, stepDur, from (the first position shown: a window in the middle of a long table, e.g. 14 of 36).
CARDS.climb = function (c, ct, cx, cy) {
  const St = c.steps || []; if (!St.length) return;
  const p0 = c.from || 1, n = c.show || 10, rh = c.rowH || 62, w = c.w || 860, head = c.title ? 122 : 74, h = head + n * rh + 26, dur = c.stepDur || 0.55;
  const k0 = eOut(pr(ct, 0, 0.35)); if (k0 <= 0) return;
  const T = i => i === 0 ? -1 : (St[i].t != null ? St[i].t : 0.6 + i * 0.8);
  let k = 0; for (let i = 1; i < St.length; i++) if (ct >= T(i)) k = i;
  const e = k === 0 ? 1 : ease(pr(ct, T(k), dur));
  const map = s => { const m = {}; for (const r of s.rows) m[r[1]] = r; return m; };
  const A = map(St[Math.max(0, k - 1)]), Bm = map(St[k]), first = map(St[0]);
  ctx.save(); ctx.globalAlpha *= k0; ctx.translate(cx, cy - h / 2 + (1 - k0) * 30);
  const sc = 1 + 0.012 * ct; ctx.scale(sc, sc);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.fillStyle = 'rgba(8,10,15,0.88)'; rrect(-w / 2, 0, w, h, 28); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.textBaseline = 'middle';
  if (c.title) { font(600, 24, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.textAlign = 'center'; ctx.fillText(c.title.toUpperCase(), 0, 40); }
  const lab = St[k].label;
  if (lab) {   // what just happened (e.g. "MD27 · W 4–2 Doncaster"), popping on each step
    const pk = k === 0 ? 1 : eBack(pr(ct, T(k), 0.3)); font(800, 26, 'Inter', '1px'); const tw = ctx.measureText(lab).width + 40;
    ctx.save(); ctx.translate(0, head - 38); ctx.scale(pk, pk); ctx.fillStyle = c.labelColor || '#1f8a4c'; rrect(-tw / 2, -22, tw, 44, 22); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(lab, 0, 1); ctx.restore();
  }
  ctx.save(); rrect(-w / 2 + 10, head - 4, w - 20, n * rh + 8, 14); ctx.clip();
  for (const z of c.zones || []) { ctx.fillStyle = z.color || '#2ecc71'; ctx.fillRect(-w / 2 + 14, head + (z.from - p0) * rh + 4, 6, (z.to - z.from + 1) * rh - 8); }
  const names = [...new Set([...Object.keys(A), ...Object.keys(Bm)])];
  const rowAt = nm => { const pa = (A[nm] || [99])[0], pb = (Bm[nm] || [99])[0]; return { p: lerp(pa, pb, e), pa, pb,
    pts: Math.round(lerp((A[nm] || [0, 0, 0])[2], (Bm[nm] || [0, 0, 0])[2], e)) }; };
  const draw = (nm, focus) => {
    const r = rowAt(nm), y = head + (r.p - p0) * rh; if (y > head + n * rh + 2 || y < head - rh) return;
    const moving = focus && Math.abs(r.pa - r.pb) > 0 && e < 1, s = moving ? 1 + 0.04 * Math.sin(Math.PI * e) : 1;
    ctx.save(); ctx.translate(0, y + rh / 2); ctx.scale(s, s);
    if (!focus && r.pa !== r.pb && e < 1) ctx.globalAlpha *= 1 - 0.75 * Math.sin(Math.PI * e);   // other clubs swapping places ghost as they cross
    if (focus) { ctx.shadowColor = 'rgba(241,196,83,0.6)'; ctx.shadowBlur = moving ? 28 : 14; const g = ctx.createLinearGradient(0, -rh / 2, 0, rh / 2);
      g.addColorStop(0, '#f7d77a'); g.addColorStop(1, '#e0a92e'); ctx.fillStyle = g; rrect(-w / 2 + 26, -rh / 2 + 4, w - 52, rh - 8, 12); ctx.fill(); ctx.shadowBlur = 0; }
    else if (Math.round(r.p) % 2) { ctx.fillStyle = 'rgba(255,255,255,0.045)'; rrect(-w / 2 + 26, -rh / 2 + 4, w - 52, rh - 8, 10); ctx.fill(); }
    const ink = focus ? '#14110a' : '#eef0f4', pos = e < 0.5 ? r.pa : r.pb;
    font(700, 26, 'Mono'); ctx.textAlign = 'right'; ctx.fillStyle = focus ? ink : '#9aa1ad'; ctx.fillText(String(pos), -w / 2 + 92, 1);
    ctx.fillStyle = (c.colors || {})[nm] || '#5b6270'; rrect(-w / 2 + 110, -15, 14, 30, 4); ctx.fill();
    font(focus ? 800 : 600, 29, 'Inter'); ctx.textAlign = 'left'; ctx.fillStyle = ink; ctx.fillText(nm, -w / 2 + 140, 1);
    font(800, 30, 'Inter'); ctx.textAlign = 'right'; ctx.fillText(String(r.pts), w / 2 - 48, 1);
    if (focus && first[nm]) {   // places gained (or lost) since the first step
      const d = first[nm][0] - (e < 0.5 ? r.pa : r.pb);
      if (d) { const txt = (d > 0 ? '▲ ' : '▼ ') + Math.abs(d); font(800, 24, 'Inter'); const tw = ctx.measureText(txt).width + 24;
        ctx.fillStyle = d > 0 ? '#1f8a4c' : '#d6283b'; rrect(w / 2 - 150 - tw, -18, tw, 36, 18); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(txt, w / 2 - 150 - tw / 2, 1); }
    }
    ctx.restore();
  };
  for (const nm of names) if (nm !== c.focus) draw(nm, false);
  if (c.focus) draw(c.focus, true);
  ctx.restore();
  font(600, 20, 'Mono', '3px'); ctx.fillStyle = '#8d94a1'; ctx.textAlign = 'right'; ctx.fillText('PTS', w / 2 - 48, head - 38);
  ctx.restore();
};
CARDS.climb.noSlide = true;

// Shot timeline (built for videos/pochettino-debut): every shot of a match on a minute track. A playhead sweeps the match; home shots stack above the axis and
// away shots below; filled = on target, ring = off target, small faint ring = blocked, a gold ball = goal; a red-card marker; live shot counters and goal pills.
// shots: [{min, side: "home"|"away", kind: "goal"|"saved"|"missed"|"blocked", who}], events: [{min, side, kind: "red", label}], total (minutes incl. stoppage),
// ht (half-time minute), dur (seconds the playhead takes), home/away: {name, color}, title, w, h, startT.
CARDS.shotline = function (c, ct, cx, cy) {
  const w = c.w || 940, h = c.h || 600, total = c.total || 94, dur = c.dur || 4, t0 = c.startT != null ? c.startT : 0.35;
  const k0 = eOut(pr(ct, 0, 0.35)); if (k0 <= 0) return;
  const Hm = c.home || { name: 'HOME', color: '#d11317' }, Aw = c.away || { name: 'AWAY', color: '#f4f4f2' }, sh = c.shots || [], evs = c.events || [];
  const x0 = -w / 2 + 52, x1 = w / 2 - 52, X = m => lerp(x0, x1, m / total), popT = m => t0 + (m / total) * dur;
  const top = 240, bot = h - 78, axis = (top + bot) / 2, ph = Math.max(0, Math.min(1, (ct - t0) / dur));
  ctx.save(); ctx.globalAlpha *= k0; ctx.translate(cx, cy - h / 2 + (1 - k0) * 30); { const pu = 1 + 0.012 * ct; ctx.translate(0, h / 2); ctx.scale(pu, pu); ctx.translate(0, -h / 2); }   // a slow push-in so a held card never sits still
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.fillStyle = 'rgba(8,10,15,0.9)'; rrect(-w / 2, 0, w, h, 28); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.textBaseline = 'middle';
  if (c.title) { font(600, 24, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.textAlign = 'center'; ctx.fillText(c.title.toUpperCase(), 0, 40); }
  // live counters: shots so far and how many were on target
  for (const [sd, T] of [['home', Hm], ['away', Aw]]) {
    const left = sd === 'home', n = sh.filter(s => s.side === sd && ct >= popT(s.min)).length, on = sh.filter(s => s.side === sd && ct >= popT(s.min) && (s.kind === 'goal' || s.kind === 'saved')).length;
    const bx = left ? -w / 2 + 44 : w / 2 - 44;
    ctx.textAlign = left ? 'left' : 'right'; font(800, 25, 'Inter', '3px'); ctx.fillStyle = T.color; ctx.fillText(T.name.toUpperCase(), bx, 92);
    font(900, 82, 'Inter', '-2px'); const ns = String(n), nw = ctx.measureText(ns).width; ctx.fillStyle = '#fff'; ctx.fillText(ns, bx, 148);
    font(600, 19, 'Mono', '2px'); ctx.fillStyle = '#9aa1ad'; ctx.textAlign = left ? 'left' : 'right'; ctx.fillText(on + ' ON TARGET', left ? bx + nw + 16 : bx - nw - 16, 152);
  }
  // goal pills (all positions fixed up front, so nothing shifts as they pop)
  const goals = sh.filter(s => s.kind === 'goal').sort((a, b) => a.min - b.min);
  font(800, 23, 'Inter'); const pw = goals.map(g => ctx.measureText(g.min + "' " + g.who).width + 38), gp = 12, tw = pw.reduce((a, b) => a + b, 0) + gp * Math.max(0, goals.length - 1);
  let px = -tw / 2;
  goals.forEach((g, i) => {
    const a = eBack(pr(ct, popT(g.min), 0.3)), mx = px + pw[i] / 2; px += pw[i] + gp; if (a <= 0) return;
    ctx.save(); ctx.translate(mx, 196); ctx.scale(a, a); ctx.fillStyle = (g.side === 'home' ? Hm : Aw).color; rrect(-pw[i] / 2, -22, pw[i], 44, 22); ctx.fill();
    font(800, 23, 'Inter'); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(g.min + "' " + g.who, 0, 1); ctx.restore();
  });
  // axis, half-time line and minute scale
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0 - 12, axis); ctx.lineTo(x1 + 12, axis); ctx.stroke();
  if (c.ht != null) { ctx.save(); ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(c.ht), top - 4); ctx.lineTo(X(c.ht), bot + 4); ctx.stroke(); ctx.restore();
    font(700, 17, 'Mono', '3px'); ctx.fillStyle = '#6f7889'; ctx.textAlign = 'center'; ctx.fillText('HT', X(c.ht), top - 18); }
  font(600, 19, 'Mono'); ctx.fillStyle = '#8d94a1'; ctx.textAlign = 'center';
  for (const m of c.ticks || [0, 15, 30, 45, 60, 75, 90]) { ctx.fillText(m + "'", X(m), bot + 34); ctx.fillRect(X(m) - 1, bot + 8, 2, 8); }
  // lay the shots out in rows, so no two overlap
  const lay = [];
  for (const sd of ['home', 'away']) {
    const items = sh.filter(s => s.side === sd).slice().sort((a, b) => a.min - b.min), rows = [];
    for (const s of items) {
      const r = s.kind === 'goal' ? 20 : s.kind === 'blocked' ? 8 : 11.5, x = X(s.min);
      let i = 0; while (rows[i] != null && rows[i] > x - r - 4) i++;
      rows[i] = x + r; lay.push({ s, x, y: axis + (sd === 'home' ? -1 : 1) * (32 + i * 33), r, i });
    }
  }
  for (const L of lay) {
    const s = L.s, a = eBack(pr(ct, popT(s.min), 0.25)); if (a <= 0) continue;
    const col = (s.side === 'home' ? Hm : Aw).color;
    ctx.save(); ctx.translate(L.x, L.y); ctx.scale(a, a);
    if (s.kind === 'goal') { ctx.shadowColor = '#f1c453'; ctx.shadowBlur = 26; ctx.fillStyle = '#f1c453'; ctx.beginPath(); ctx.arc(0, 0, L.r + 5, 0, 7); ctx.fill(); ctx.shadowBlur = 0; drawBall(0, 0, L.r); }
    else if (s.kind === 'saved') { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, L.r, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2; ctx.stroke(); }
    else if (s.kind === 'missed') { ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, L.r - 2, 0, 7); ctx.stroke(); }
    else { ctx.globalAlpha *= 0.6; ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, L.r, 0, 7); ctx.stroke(); }
    ctx.restore();
  }
  // red cards (and other events): a glowing card on the axis side of the team, with a label under it
  for (const e of evs) {
    const a = eBack(pr(ct, popT(e.min), 0.3)); if (a <= 0) continue;
    const sg = e.side === 'home' ? -1 : 1, x = X(e.min), y = axis + sg * 30;
    ctx.save(); ctx.translate(x, y); ctx.scale(a, a); ctx.shadowColor = '#e3132b'; ctx.shadowBlur = 24; ctx.fillStyle = '#e3132b'; rrect(-12, -17, 24, 34, 4); ctx.fill(); ctx.restore();
    if (e.label) { ctx.save(); ctx.globalAlpha *= Math.min(1, a); font(800, 23, 'Inter'); ctx.fillStyle = '#ff6b78'; ctx.textAlign = 'left'; ctx.fillText(e.label, Math.min(x - 14, w / 2 - 30 - ctx.measureText(e.label).width), axis + sg * 104); ctx.restore(); }
  }
  // the playhead
  const fade = 1 - pr(ct, t0 + dur, 0.5);
  if (ct > t0 && fade > 0) {
    const px2 = X(total * ph);
    ctx.save(); ctx.globalAlpha *= fade; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.shadowColor = '#fff'; ctx.shadowBlur = 14; ctx.beginPath(); ctx.moveTo(px2, top - 6); ctx.lineTo(px2, bot + 6); ctx.stroke(); ctx.shadowBlur = 0;
    const lab = Math.min(Math.round(total * ph), total) + "'"; font(800, 22, 'Mono'); const lw = ctx.measureText(lab).width + 24;
    ctx.fillStyle = '#fff'; rrect(px2 - lw / 2, top - 38, lw, 30, 15); ctx.fill(); ctx.fillStyle = '#10131a'; ctx.textAlign = 'center'; ctx.fillText(lab, px2, top - 22); ctx.restore();
  }
  // legend
  const leg = [['saved', 'ON TARGET'], ['missed', 'OFF TARGET'], ['blocked', 'BLOCKED']]; font(600, 16, 'Mono', '2px');
  const lw2 = leg.map(l => ctx.measureText(l[1]).width + 34), lt = lw2.reduce((a, b) => a + b, 0) + 26 * (leg.length - 1); let lx = -lt / 2;
  leg.forEach((l, i) => { ctx.fillStyle = '#7d8594'; ctx.textAlign = 'left'; ctx.fillText(l[1], lx + 24, h - 22);
    ctx.strokeStyle = '#9aa1ad'; ctx.fillStyle = '#9aa1ad'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(lx + 8, h - 22, l[0] === 'blocked' ? 5 : 7, 0, 7); l[0] === 'saved' ? ctx.fill() : ctx.stroke(); lx += lw2[i] + 26; });
  ctx.restore();
};
CARDS.shotline.noSlide = true;

// Form strip (built for videos/pochettino-debut): a run of results as chips (W green, D grey, L red) that pop one by one with the opponent under each; the last win
// rings in gold with a label (winT / winLabel) and a bracket underlines the winless run (bracket: {from, to, label}, bracketT). A "?" is a dashed chip for the next match (nextAt: it pulses gold on the word, nextLabel: "NEXT · SAT").
// results: "LWDLDDDLLDL", opps: ["HUL", ...], title, w, h, step, startT.
CARDS.form = function (c, ct, cx, cy) {
  const R = (c.results || '').split(''), n = R.length; if (!n) return;
  const w = c.w || 960, h = c.h || 350, step = c.step || 0.12, t0 = c.startT != null ? c.startT : 0.4, k0 = eOut(pr(ct, 0, 0.35)); if (k0 <= 0) return;
  const gap = (w - 60) / n, r = Math.min(34, gap * 0.42), X = i => -w / 2 + 30 + gap * (i + 0.5), yc = 150;
  const colOf = ch => ch === 'W' ? '#1f9d55' : ch === 'D' ? '#6f7889' : '#d6283b';
  ctx.save(); ctx.globalAlpha *= k0; ctx.translate(cx, cy - h / 2 + (1 - k0) * 30); { const pu = 1 + 0.012 * ct; ctx.translate(0, h / 2); ctx.scale(pu, pu); ctx.translate(0, -h / 2); }
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.fillStyle = 'rgba(8,10,15,0.9)'; rrect(-w / 2, 0, w, h, 28); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.textBaseline = 'middle';
  if (c.title) { font(600, 24, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.textAlign = 'center'; ctx.fillText(c.title.toUpperCase(), 0, 42); }
  const wi = R.lastIndexOf('W');
  R.forEach((ch, i) => {
    const a = eBack(pr(ct, t0 + i * step, 0.22)); if (a <= 0) return;
    const x = X(i);
    ctx.save(); ctx.translate(x, yc); ctx.scale(a, a);
    if (ch === '?') { ctx.setLineDash([9, 8]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.setLineDash([]); }   // a match still to come
    else { ctx.fillStyle = colOf(ch); ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); }
    if (i === wi && c.winT != null) { const g = pr(ct, c.winT, 0.45); if (g > 0) { ctx.strokeStyle = '#f1c453'; ctx.lineWidth = 6; ctx.shadowColor = '#f1c453'; ctx.shadowBlur = 30 * Math.max(0, 1 - Math.abs(g - 0.5) * 1.6); ctx.beginPath(); ctx.arc(0, 0, r + 8, 0, 7); ctx.stroke(); ctx.shadowBlur = 0; } }
    font(900, r * 0.95, 'Inter'); ctx.fillStyle = ch === '?' ? 'rgba(255,255,255,0.6)' : '#fff'; ctx.textAlign = 'center'; ctx.fillText(ch, 0, 2); ctx.restore();
    if (c.opps && c.opps[i]) { ctx.save(); ctx.globalAlpha *= Math.min(1, a); font(600, 17, 'Mono', '1px'); ctx.fillStyle = '#8d94a1'; ctx.textAlign = 'center'; ctx.fillText(c.opps[i], x, yc + r + 26); ctx.restore(); }
  });
  if (c.nextT != null) {   // the next match is named: its dashed "?" chip pulses gold and a pill says when (nextLabel)
    const ni = R.lastIndexOf('?'), g = ct - c.nextT;
    if (ni >= 0 && g > 0) {
      const x = X(ni), a = eBack(pr(ct, c.nextT, 0.3)), pulse = 0.5 + 0.5 * Math.sin(g * 7);
      ctx.save(); ctx.translate(x, yc); ctx.strokeStyle = '#f1c453'; ctx.shadowColor = '#f1c453'; ctx.shadowBlur = 24 * pulse; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, r + 8 + 6 * pulse, 0, 7); ctx.stroke(); ctx.restore();
      if (c.nextLabel) { font(800, 22, 'Inter', '1px'); const tw = ctx.measureText(c.nextLabel).width + 34; ctx.save(); ctx.translate(x, yc - r - 34); ctx.scale(a, a); ctx.fillStyle = '#f1c453'; rrect(-tw / 2, -20, tw, 40, 20); ctx.fill(); ctx.fillStyle = '#14110a'; ctx.textAlign = 'center'; ctx.fillText(c.nextLabel, 0, 1); ctx.restore(); }
    }
  }
  if (c.winLabel && c.winT != null && wi >= 0) {   // "LAST WIN · 30 AUG" above the last win
    const a = eBack(pr(ct, c.winT, 0.3)); if (a > 0) { font(800, 22, 'Inter', '1px'); const tw = ctx.measureText(c.winLabel).width + 34;
      ctx.save(); ctx.translate(X(wi), yc - r - 34); ctx.scale(a, a); ctx.fillStyle = '#f1c453'; rrect(-tw / 2, -20, tw, 40, 20); ctx.fill(); ctx.fillStyle = '#14110a'; ctx.textAlign = 'center'; ctx.fillText(c.winLabel, 0, 1); ctx.restore(); } }
  if (c.bracket && c.bracketT != null) {
    const b = c.bracket, g = ease(pr(ct, c.bracketT, 0.5)), by = yc + r + 62, xa = X(b.from) - r, xb = lerp(xa, X(b.to) + r, g);
    if (g > 0) { ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(xa, by - 14); ctx.lineTo(xa, by); ctx.lineTo(xb, by); if (g >= 1) ctx.lineTo(xb, by - 14); ctx.stroke(); }
    const a = eBack(pr(ct, c.bracketT + 0.35, 0.3)); if (a > 0 && b.label) { font(800, 28, 'Inter', '1px'); const tw = ctx.measureText(b.label).width + 44;
      ctx.save(); ctx.translate((X(b.from) + X(b.to)) / 2, by + 56); ctx.scale(a, a); ctx.fillStyle = '#d6283b'; rrect(-tw / 2, -26, tw, 52, 26); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(b.label, 0, 2); ctx.restore(); }
  }
  ctx.restore();
};
CARDS.form.noSlide = true;

// Points pace (built for videos/city-part-4): a team's points after each matchday against what the model expected. Both lines draw across the chart; pins mark
// chosen matchdays (a dot on the actual line + a small label); on gapT|gapAt a red bracket pops with the gap.
// expected, actual: cumulative points after matchday 1..n; pins: [{i (0-based matchday), label, color, dy (label offset in px, default 46 = below; negative = above)}], startT, dur, gapT|gapAt, gapLabel ("−8"), title, w, h,
// names: {expected, actual} (legend), top (y-axis maximum, default the next 10 above the data), linear (draw at a constant pace), warp ([[time fraction, progress], ...]: fast then slow), push (slow zoom per second, default 0.012), pins[].at|t (pop on a word, once the line has reached it).
CARDS.pace = function (c, ct, cx, cy) {
  const E = c.expected || [], A = c.actual || [], n = Math.max(E.length, A.length); if (!n) return;
  const w = c.w || 900, h = c.h || 700, t0 = c.startT != null ? c.startT : 0.4, dur = c.dur || 3.2, k0 = eOut(pr(ct, 0, 0.35)); if (k0 <= 0) return;
  const top = c.top || Math.ceil(Math.max(...E, ...A) / 10) * 10, px0 = -w / 2 + 96, px1 = w / 2 - 215, py0 = h - 100, py1 = 190;
  const X = i => px0 + (px1 - px0) * (i + 1) / n, Y = v => py0 + (py1 - py0) * v / top;
  const raw = pr(ct, t0, dur); let g = c.linear ? raw : ease(raw);
  if (c.warp) { const K = c.warp; g = K[K.length - 1][1]; for (let i = 1; i < K.length; i++) if (raw <= K[i][0]) { g = lerp(K[i - 1][1], K[i][1], (raw - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); break; } }   // warp: [[time fraction, progress], ...] speeds the line up and slows it down
  const m = g * n, nm = c.names || {};
  const poly = arr => [[X(-1), Y(0)]].concat(arr.map((v, i) => [X(i), Y(v)]));
  const drawn = P => { const out = [P[0]]; for (let j = 1; j < P.length; j++) { const f = Math.max(0, Math.min(1, m - (j - 1))); if (f <= 0) break; out.push([lerp(P[j - 1][0], P[j][0], f), lerp(P[j - 1][1], P[j][1], f)]); } return out; };
  ctx.save(); ctx.globalAlpha *= k0; ctx.translate(cx, cy - h / 2 + (1 - k0) * 30); { const pu = 1 + (c.push != null ? c.push : 0.012) * ct; ctx.translate(0, h / 2); ctx.scale(pu, pu); ctx.translate(0, -h / 2); }
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 30; ctx.fillStyle = 'rgba(8,10,15,0.9)'; rrect(-w / 2, 0, w, h, 28); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
  ctx.textBaseline = 'middle';
  if (c.title) { font(600, 24, 'Mono', '4px'); ctx.fillStyle = '#e6e8ec'; ctx.textAlign = 'center'; ctx.fillText(c.title.toUpperCase(), 0, 44); }
  // legend
  ctx.save(); ctx.setLineDash([12, 9]); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-w / 2 + 56, 104); ctx.lineTo(-w / 2 + 116, 104); ctx.stroke(); ctx.restore();
  font(700, 22, 'Mono', '2px'); ctx.textAlign = 'left'; ctx.fillStyle = '#e6e8ec'; ctx.fillText((nm.expected || 'MODEL EXPECTED').toUpperCase(), -w / 2 + 130, 104);
  ctx.strokeStyle = '#f1c453'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(24, 104); ctx.lineTo(84, 104); ctx.stroke();
  ctx.fillStyle = '#f1c453'; ctx.fillText((nm.actual || 'ACTUAL').toUpperCase(), 98, 104);
  // grid + axis labels
  font(600, 20, 'Mono'); ctx.textAlign = 'right'; ctx.strokeStyle = 'rgba(255,255,255,0.09)'; ctx.lineWidth = 2;
  for (let v = 0; v <= top; v += 10) { const y = Y(v); ctx.beginPath(); ctx.moveTo(px0, y); ctx.lineTo(px1 + 24, y); ctx.stroke(); ctx.fillStyle = '#7d8594'; ctx.fillText(String(v), px0 - 14, y); }
  ctx.textAlign = 'center'; ctx.fillStyle = '#7d8594'; for (const i of [0, 4, 9, 14, 19, n - 1]) if (i < n) ctx.fillText(String(i + 1), X(i), py0 + 32);
  font(600, 18, 'Mono', '3px'); ctx.fillText('MATCHDAY', (px0 + px1) / 2, py0 + 68);
  // expected (dotted white) and actual (solid gold)
  const PE = drawn(poly(E)), PA = drawn(poly(A));
  const line = (P, col, wd, dash) => { if (P.length < 2) return; ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; if (dash) ctx.setLineDash(dash);
    ctx.shadowColor = col; ctx.shadowBlur = dash ? 0 : 14; ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (const q of P.slice(1)) ctx.lineTo(q[0], q[1]); ctx.stroke(); ctx.restore(); };
  line(PE, '#ffffff', 6, [12, 9]); line(PA, '#f1c453', 9);
  for (const [P, col] of [[PE, '#ffffff'], [PA, '#f1c453']]) { const q = P[P.length - 1]; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(q[0], q[1], 11, 0, 7); ctx.fill(); }
  // pins on the actual line
  for (const pin of c.pins || []) {
    const a = pin.t != null ? (m >= pin.i + 0.4 ? eBack(pr(ct, pin.t, 0.35)) : 0) : eBack(pr(m, pin.i + 0.55, 0.45)); if (a <= 0 || pin.i >= A.length) continue;   // a pin with t pops on its word, otherwise as the line reaches it
    const x = X(pin.i), y = Y(A[pin.i]), col = pin.color || '#d6283b';
    ctx.save(); ctx.translate(x, y); ctx.scale(a, a); ctx.fillStyle = col; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 14, 0, 7); ctx.fill(); ctx.stroke();
    if (pin.label) { font(800, 22, 'Inter', '1px'); const tw = ctx.measureText(pin.label).width + 28; ctx.translate(0, pin.dy != null ? pin.dy : 46); ctx.fillStyle = col; rrect(-tw / 2, -20, tw, 40, 20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(pin.label, 0, 1); }
    ctx.restore();
  }
  // the end numbers and the gap
  const k1 = eBack(pr(ct, t0 + dur, 0.35));
  if (k1 > 0) {
    const ye = Y(E[E.length - 1]), ya = Y(A[A.length - 1]), xr = px1 + 40;
    ctx.save(); ctx.translate(xr, ye - 6); ctx.scale(k1, k1); font(900, 66, 'Inter', '-2px'); ctx.textAlign = 'left'; ctx.fillStyle = '#ffffff'; ctx.fillText(String(Math.round(E[E.length - 1])), 0, -30); ctx.restore();
    ctx.save(); ctx.translate(xr, ya + 6); ctx.scale(k1, k1); font(900, 66, 'Inter', '-2px'); ctx.textAlign = 'left'; ctx.fillStyle = '#f1c453'; ctx.fillText(String(Math.round(A[A.length - 1])), 0, 36); ctx.restore();
    if (c.gapT != null) {
      const gk = ease(pr(ct, c.gapT, 0.5)), by = lerp(ye, ya, gk), xb = px1 + 26;
      if (gk > 0) { ctx.strokeStyle = '#ff4d5e'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(xb, ye); ctx.lineTo(xb, by); ctx.stroke(); }
      const pk = eBack(pr(ct, c.gapT + 0.3, 0.3));
      if (pk > 0 && c.gapLabel) { font(900, 40, 'Inter'); const tw = ctx.measureText(c.gapLabel).width + 40; ctx.save(); ctx.translate(xr + 118, (ye + ya) / 2); ctx.scale(pk, pk);
        ctx.fillStyle = '#d6283b'; rrect(-tw / 2, -30, tw, 60, 30); ctx.fill(); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(c.gapLabel, 0, 2); ctx.restore(); }
    }
  }
  ctx.restore();
};
CARDS.pace.noSlide = true;

function drawSpeedlines(b, lt) {
  for (const sl of b.speedlines || []) {
    const r = lt - (sl.t || 0), d = sl.dur || 1.2;
    if (r < 0 || r > d) continue;
    const a = (1 - r / d) * (sl.amount || 1), R = rng(31), cx = W / 2, cy = sl.y || H * 0.6;
    ctx.save(); ctx.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const an = R() * 6.28, ph = R(), sp = 0.6 + R();
      const u = ((ph + r * sp * 1.6) % 1), r0 = 380 + u * 900, len = 120 + R() * 260;
      ctx.strokeStyle = `rgba(255,255,255,${0.35 * a * (1 - u)})`; ctx.lineWidth = 2 + R() * 3;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); ctx.lineTo(cx + Math.cos(an) * (r0 + len), cy + Math.sin(an) * (r0 + len)); ctx.stroke();
    }
    ctx.restore();
  }
}
CARDS.ballnumber.selfExit = true;
CARDS.trophies.noSlide = true;
CARDS.meter.noSlide = true;

// Sound cue times each card produces, relative to the card's start time.
function cardEvents(c) {
  const ev = [];
  const ticks = (a, d) => { for (let t = a; t < a + d; t += 0.075) ev.push({ t, type: 'tick' }); };
  switch (c.type) {
    case 'simhud': { if (c.counter === false) break; const c0 = c.countT != null ? c.countT : 0.1; ticks(c0, Math.min(1.4, (c.dur || 2.2) * 0.8)); break; }
    case 'simrun': { const c0 = c.countT != null ? c.countT : 0.2; ticks(c0, Math.min(1.4, (c.dur || 2.4) * 0.8)); if (c.stampT != null) ev.push({ t: c.stampT, type: 'impact' }); break; }
    case 'odds': { const lT = c.litT != null ? c.litT : 0.9, st = c.litStep || 0.14; ev.push({ t: 0.05, type: 'swish' });
      if (st < 0.07) ticks(lT, Math.min(1.4, (c.lit || 0) * st)); else for (let i = 0; i < Math.min(c.lit || 0, Math.floor(1.4 / st)); i++) ev.push({ t: lT + i * st, type: 'pop' });
      ev.push({ t: lT + (c.lit || 0) * st + 0.1, type: 'swipe' });
      if (c.extra) { const xt = c.extra.t != null ? c.extra.t : lT + (c.lit || 0) * st + 0.7; for (let i = 0; i < Math.min(c.extra.n || 0, 10); i++) ev.push({ t: xt + i * 0.12, type: 'pop' }); ev.push({ t: xt + 0.05, type: 'impact' }); } break; }
    case 'scard': { ev.push({ t: 0.02, type: 'whoosh' }, { t: 0.4, type: c.rarity === 'bronze' ? 'pop' : 'impact' }); ticks(0.4, 0.45); ev.push({ t: 1.0, type: 'swish' }); if (c.rarity === 'elite') ev.push({ t: 0.45, type: 'crowd' }); break; }
    case 'pace': { const t0 = c.startT != null ? c.startT : 0.4; ticks(t0, Math.min(1.4, c.dur || 3.2)); for (const pn of c.pins || []) if (pn.t != null) ev.push({ t: pn.t, type: 'pop' }); if (c.gapT != null) ev.push({ t: c.gapT + 0.1, type: 'impact' }); break; }
    case 'seesaw': for (const it of c.items || []) if (it.t != null) ev.push({ t: it.t, type: 'pop' }); break;
    case 'varcheck': (c.steps || []).forEach(st => { if (st.t != null) ev.push({ t: st.t, type: st.kind === 'whistle' ? 'whistle' : 'pop' }); }); if (c.verdict && c.verdict.t != null) ev.push({ t: c.verdict.t, type: 'impact' }); break;
    case 'puff': ev.push({ t: 0.0, type: 'thud' }); break;
    case 'sound': ev.push({ t: 0.0, type: c.name || 'pop' }); break;
    case 'pentrack': (c.items || []).forEach(m => { if (m.t != null && m.t < 90 && m.state !== 'empty') ev.push({ t: m.t, type: m.state === 'hit' ? 'pop' : 'thud' }); }); break;
    case 'pledge': { const lT = c.likeT != null ? c.likeT : 0.9, d = c.dur || 1.4, sT = c.shortT != null ? c.shortT : lT + d + 0.3; ev.push({ t: 0.02, type: 'pop' }); ticks(lT, Math.min(1.2, d * 0.85)); ev.push({ t: sT, type: 'impact' });
      if (c.result) ev.push({ t: c.resultT != null ? c.resultT : sT + 0.9, type: 'impact' }); break; }
    case 'shotline': { const t0 = c.startT != null ? c.startT : 0.35, d = c.dur || 4, tot = c.total || 94; ev.push({ t: 0.05, type: 'swish' });
      (c.shots || []).forEach((sh, i) => { if (sh.kind === 'goal') ev.push({ t: t0 + sh.min / tot * d, type: 'impact' }); else if (i % 2 === 0) ev.push({ t: t0 + sh.min / tot * d, type: 'tick' }); });
      for (const e of c.events || []) ev.push({ t: t0 + e.min / tot * d, type: 'pop' }); break; }
    case 'form': { const t0 = c.startT != null ? c.startT : 0.4, n = (c.results || '').length, st = c.step || 0.12; ticks(t0, Math.min(1.4, n * st)); if (c.bracketT != null) ev.push({ t: c.bracketT + 0.35, type: 'impact' }); if (c.nextT != null) ev.push({ t: c.nextT, type: 'pop' }); break; }
    case 'climb': (c.steps || []).forEach((st, i) => { if (i && st.t != null) ev.push({ t: st.t, type: 'whoosh' }, { t: st.t + (c.stepDur || 0.55), type: 'pop' }); }); break;
    case 'crown': ev.push({ t: 0.42, type: 'impact' }); for (const m of c.items || []) if (m.t != null) ev.push({ t: m.t, type: 'whoosh' }); break;
    case 'subboard': ev.push({ t: 0.05, type: 'swish' }, { t: 0.45, type: 'pop' }, { t: c.swapT != null ? c.swapT : (typeof c.swapAt === 'number' ? c.swapAt : 0.9), type: 'pop' }); break;
    case 'flip': c.groups.forEach((g, i) => ticks(0.35 + i * 0.25, 1.3)); break;
    case 'big': ticks(0.25, (c.countDur || 1.3) * 0.85); ev.push({ t: 0.25 + (c.countDur || 1.3), type: 'impact' }); break;
    case 'vs': c.items.forEach((g, i) => ticks(0.35 + i * 0.3, 1.0)); break;
    case 'table': ticks(0.5, 1.1); if (c.moveT != null) ev.push({ t: c.moveT, type: 'swipe' }); if (c.pill) ev.push({ t: c.moveT != null ? c.moveT + 1.0 : 1.9, type: 'pop' }); break;
    case 'tally': if (c.items) c.items.forEach(it => ev.push({ t: it.t || 0, type: it.mark === 'x' ? 'impact' : 'pop' })); else if (c.newT != null) ev.push({ t: c.newT, type: 'impact' }); break;
    case 'bars': c.rows.forEach((r, i) => ticks(0.4 + i * 0.35, 1.1)); break;
    case 'orb': ticks(0.3, 1.6); ev.push({ t: 2.1, type: 'impact' }); break;
    case 'ballnumber': ev.push({ t: 1.0, type: 'impact' }); if (c.count != null) ticks(0.3, 1.5); break;
    case 'board': {
      const n = c.rows.length, end = 0.15 + n * 0.07 + 13 * 0.025 + 0.4;
      if (!c._prev || c.rows.some((r, i) => !c._prev.rows[i] || c._prev.rows[i].name !== r.name || c._prev.rows[i].value !== r.value)) {
        for (let t = 0.15; t < end; t += 0.035) ev.push({ t, type: 'tick' });
      }
      if (c.rows.some(r => r.from != null || r.strike)) {
        ev.push({ t: (c.swapAt || 1.5) - 0.6, type: 'swish' });
        for (let t = c.swapAt || 1.5; t < (c.swapAt || 1.5) + 0.5; t += 0.035) ev.push({ t, type: 'tick' });
      }
      if (c.rows.some(r => r.delta)) ev.push({ t: (c.swapAt || 1.5) + 0.35, type: 'pop' });
      if (c.caption) ev.push({ t: c.captionAt != null ? c.captionAt : 2.0, type: 'pop' });
      (c.focusPath || []).slice(1).forEach(p => ev.push({ t: p.t, type: 'swipe' }));
      break;
    }
    case 'newspaper': ev.push({ t: 0, type: 'whoosh' }, { t: c.spin || 1.4, type: 'impact' }); break;
    case 'ballpath': ev.push({ t: 0, type: 'swish' }); if (c.flash !== false) ev.push({ t: c.dur || 1.6, type: 'crowd' }); else ev.push({ t: c.dur || 1.6, type: 'pop' }); break;
    case 'receipt': { const n = (c.lines || []).length + (c.total ? 1 : 0) + 1; for (let i = 0; i < n; i++) for (let t = 0.2 + i * (c.step || 0.45); t < 0.2 + i * (c.step || 0.45) + 0.25; t += 0.03) ev.push({ t, type: 'tick' }); break; }
    case 'stamp': ev.push({ t: 0.16, type: 'impact' }); break;
    case 'fates': (c.items || []).forEach(it => { if (it.t != null && it.t < 90) ev.push({ t: it.t, type: 'swipe' }, { t: it.t + 0.5, type: it.fate === 'up' || it.fate === 'win' ? 'pop' : 'impact' }); }); break;
    case 'trapdoor': (c.items || []).forEach(it => { const t = it.t != null ? it.t : 0.8; ev.push({ t, type: it.stay ? 'pop' : 'impact' }); if (!it.stay) ev.push({ t: t + 0.15, type: 'whoosh' }); }); break;
    case 'divisions': (c.moves || []).forEach((m, i) => { const t = m.t != null ? m.t : 0.7 + i * 0.55; ev.push({ t, type: 'whoosh' }, { t: t + (m.dur || 0.55), type: m.to > m.from ? 'impact' : 'pop' }); }); break;
    case 'sinking': (c.steps || []).forEach(st => { if (st.t != null && st.t < 90) ev.push({ t: st.t, type: 'impact' }); }); break;
    case 'ladder': (c.items || []).forEach(it => { const t = it.t != null ? it.t : 0.3; if (t < 90) ev.push({ t, type: 'whoosh' }, { t: t + (it.dur || 0.9), type: it.done ? 'pop' : 'impact' }); }); break;
    case 'timeline': (c.events || []).forEach(e => { const t = e.t != null ? e.t : 0.4; ev.push({ t: t + 0.35, type: 'impact' }); }); if (c.bracket && c.bracket.t != null) ev.push({ t: c.bracket.t, type: 'whoosh' }, { t: c.bracket.t + 0.5, type: 'impact' }); break;
    case 'drawpot': for (let t = 0.3; t < Math.min(c.pickT != null ? c.pickT : 2.5, 3); t += 0.22) ev.push({ t, type: 'tick' }); if (c.pickT != null) ev.push({ t: c.pickT, type: 'whoosh' }, { t: c.pickT + 0.45, type: 'pop' }); break;
    case 'streak': { const f = c.fill != null ? c.fill : 1.2; if (c.marks) { c.marks.forEach((m, i) => ev.push({ t: 0.1 + f * i / c.marks.length, type: m ? 'pop' : 'tick' })); break; } for (let t = 0.1; t < f; t += 0.07) ev.push({ t, type: 'tick' }); if (c.breakT != null) ev.push({ t: c.breakT, type: 'impact' }, { t: c.breakT + 0.15, type: 'whoosh' }); break; }
    case 'scorebug': if (c.from) ev.push({ t: c.goalT != null ? c.goalT : 0.5, type: 'pop' }); break;
    case 'stopwatch': { const lt = c.lockT != null ? c.lockT : 0.3 + (c.dur || 1.6); for (let t = 0.3; t < lt - 0.05; t += 0.09) ev.push({ t, type: 'tick' }); ev.push({ t: lt, type: 'impact' }); break; }
    case 'rank': ev.push({ t: 0.2, type: 'impact' }); break;
    case 'coin': { const lt = c.landT != null ? c.landT : 1.6; ev.push({ t: 0.2, type: 'whoosh' }); for (let t = 0.3; t < lt; t += 0.12) ev.push({ t, type: 'tick' }); ev.push({ t: lt, type: 'impact' }); break; }
    case 'dog': if (c.coins) for (let i = 0; i < (c.coinN || 8); i++) ev.push({ t: 0.9 + i * (c.coinStep || 0.45), type: 'tick' }); else ev.push({ t: 0, type: 'pop' }); break;
    case 'ledger': { ev.push({ t: 0, type: 'whoosh' }); const tt = 0.5 + (c.rows || []).length * (c.step || 0.45) + 0.2; for (let t = tt; t < tt + 0.9; t += 0.07) ev.push({ t, type: 'tick' }); ev.push({ t: tt + 0.9, type: 'impact' }); break; }
    case 'shirtflip': { const ft = c.flipT != null ? c.flipT : 1.2; ev.push({ t: 0, type: 'pop' }, { t: ft, type: 'whoosh' }, { t: ft + 0.7, type: 'impact' }); break; }
    case 'career': ev.push({ t: 0, type: 'whoosh' }); (c.items || []).forEach(it => { if (it.t != null) ev.push({ t: it.t, type: 'swipe' }, { t: it.t + 0.5, type: 'pop' }); }); break;
    case 'leak': { ev.push({ t: 0, type: 'pop' }); const n = c.value || 10, d = c.dur || 2.4; for (let i = 0; i < n; i++) ev.push({ t: 0.4 + i / n * d, type: 'tick' }); ev.push({ t: 0.4 + d, type: 'impact' }); break; }
    case 'gauge': { const st = c.settleT != null ? c.settleT : 1.6; ev.push({ t: 0, type: 'whoosh' }); for (let t = 0.3; t < st; t += 0.16) ev.push({ t, type: 'tick' }); ev.push({ t: st + 0.6, type: 'impact' }); break; }
    case 'lineup': ev.push({ t: 0, type: 'whoosh' }); if (!c.instant) (c.items || []).forEach((it, i) => ev.push({ t: it.t != null ? it.t : 0.25 + i * 0.07, type: it.t != null ? 'pop' : 'tick' })); if (c.empty) ev.push({ t: c.empty.t != null ? c.empty.t : 1.2, type: 'impact' }); break;
    case 'ballot': { ev.push({ t: 0, type: 'pop' }); const n = c.n || 16, d = c.dur || 2.2; for (let i = 0; i < n; i += 2) ev.push({ t: 0.9 + i / n * d, type: 'tick' }); break; }
    case 'photofinish': { const d = c.dur || 1.8; ev.push({ t: 0.3, type: 'whoosh' }); for (let t = 0.4; t < 0.35 + d; t += 0.08) ev.push({ t, type: 'tick' }); ev.push({ t: 0.35 + d, type: 'impact' }); if (c.gap) ev.push({ t: c.gapT != null ? c.gapT : 0.6 + d, type: 'pop' }); break; }
    case 'crossoff': { ev.push({ t: 0, type: 'whoosh' }); const t0 = c.crossT != null ? c.crossT : 0.5, d = c.dur || 1.6; for (let t = t0; t < t0 + d; t += 0.07) ev.push({ t, type: 'tick' }); ev.push({ t: t0 + d, type: 'impact' }); break; }
    case 'phone': ev.push({ t: 0, type: 'whoosh' }, { t: 0.5, type: 'pop' }); break;
    case 'varlines': ev.push({ t: 0, type: 'whoosh' }, { t: (c.dur || 0.7) + 0.1, type: 'whoosh' }, { t: c.gapAt != null ? c.gapAt : (c.dur || 0.7) * 2 + 0.2, type: 'tick' }); break;
    case 'redcard': ev.push({ t: 0.1, type: 'whoosh' }, { t: 0.45, type: 'impact' }); break;
    case 'passweb': { const pd = c.pass || 0.34, end = c.stopAt != null ? c.stopAt : (c.passFor || 6); for (let t = pd; t < end; t += pd) ev.push({ t, type: 'pop' });
      if (c.counter !== false) { ticks(0.1, (c.dur || 4) * 0.9); ev.push({ t: c.dur || 4, type: 'impact' }); } break; }
    case 'shout': ev.push({ t: 0, type: 'whoosh' }, { t: 0.3, type: 'impact' }); break;
    case 'toyresults': (c.items || []).forEach((it, i) => { const t0 = it.t != null ? it.t : i * 0.5; ev.push({ t: t0, type: 'whoosh' }, { t: t0 + 0.32, type: it.win ? 'pop' : 'impact' }); }); break;
    case 'toydoors': (c.doors || []).forEach(d => { ev.push({ t: d.t || 0, type: 'pop' }); if (d.shut != null) ev.push({ t: d.shut, type: 'impact' }); }); break;
    case 'toyquote': ev.push({ t: 0, type: 'whoosh' }, { t: 0.3, type: 'pop' }); break;
    case 'claynum': ev.push({ t: 0, type: 'whoosh' }, { t: 0.31, type: 'impact' }); break;
    case 'whiteboard': ev.push({ t: 0, type: 'whoosh' }); (c.lines || []).forEach(L => { const n = L.text.length, sp = L.speed || 0.045; for (let t = (L.t || 0); t < (L.t || 0) + n * sp; t += 0.09) ev.push({ t, type: 'tick' }); if (L.circle) ev.push({ t: L.circle.t != null ? L.circle.t : (L.t || 0) + n * sp + 0.2, type: 'swish' }); }); break;
    case 'toytable': ev.push({ t: 0, type: 'whoosh' }, { t: c.teamAt != null ? c.teamAt + 0.3 : 0.6, type: 'pop' }); (c.zones || []).forEach(z => ev.push({ t: z.t || 0, type: 'pop' })); (c.moves || []).forEach(m => ev.push({ t: m.t || 0, type: 'swipe' }, { t: (m.t || 0) + 0.6, type: 'impact' })); break;
    case 'xg': c.items.forEach(it => { ticks((it.t || 0) + 0.05, (c.dur || 1.4) * 0.9); ev.push({ t: (it.t || 0) + (c.dur || 1.4), type: 'pop' }); }); break;
    case 'swing': c.rows.forEach((r, i) => { const t0 = r.t != null ? r.t : 0.2 + i * 0.6; ev.push({ t: t0, type: 'swipe' }); ticks(t0 + 0.35, 0.9); ev.push({ t: t0 + 1.35, type: 'pop' }); }); break;
    case 'pcard': ev.push({ t: 0, type: 'whoosh' }, { t: 0.45, type: 'pop' }); break;
    case 'photo': ev.push({ t: 0, type: 'whoosh' }); if (c.ripT != null) ev.push({ t: c.ripT, type: 'impact' }, { t: c.ripT, type: 'swish' }); break;
    case 'calendar': { const n = c.to - c.from; for (let i = 1; i <= n; i++) ev.push({ t: (c.start || 0.5) + Math.pow(i / n, 1 / 1.6) * (c.dur || 2.2), type: 'swipe' }); ev.push({ t: (c.start || 0.5) + (c.dur || 2.2), type: 'impact' }); break; }
    case 'letter': for (let t = 0.5; t < 0.5 + (c.write || 2.5); t += 0.12) ev.push({ t, type: 'tick' }); break;
    case 'chalk': if (c.newT != null) ev.push({ t: c.newT, type: 'swipe' }); if (c.step && !c.rows) for (let i = c.done || 0; i < c.n; i++) ev.push({ t: (c.start || 0.4) + (i - (c.done || 0)) * c.step, type: 'swipe' });
      (c.rows || []).forEach((r, ri) => { const t0 = r.t != null ? r.t : 0.4 + ri * 0.8, st = r.step || 0.14; for (let i = 0; i < r.n; i++) ev.push({ t: t0 + i * st, type: 'swipe' }); ev.push({ t: t0 + Math.max(0, r.n - 1) * st + 0.05, type: r.n ? 'tick' : 'pop' }); }); break;
    case 'clock': for (let t = 0.3; t < 0.3 + (c.dur || 2.2); t += 0.075) ev.push({ t, type: 'tick' }); ev.push({ t: 0.3 + (c.dur || 2.2), type: 'impact' }); break;
    case 'tickets': if (c.newT != null) ev.push({ t: c.newT, type: 'swish' }, { t: c.newT + 0.5, type: 'impact' }); break;
    case 'scales': ev.push({ t: 0.3, type: 'swish' }, { t: 0.9, type: 'impact' }); for (let t = 0.3; t < 1.5; t += 0.075) ev.push({ t, type: 'tick' }); break;
    case 'poll': ev.push({ t: 0, type: 'pop' }, { t: 0.6, type: 'swipe' }); break;
    case 'comments': c.items.forEach((it, i) => ev.push({ t: it.t != null ? it.t : 0.2 + i * (c.step || 0.45), type: 'pop' })); break;
    case 'shelf': if (!c.instant) c.items.forEach((it, i) => ev.push({ t: (it.t != null ? it.t : 0.3 + i * 0.4) + 0.4, type: 'impact' })); if (c.emptyT != null) ev.push({ t: c.emptyT, type: 'pop' }); break;
    case 'tape': c.rows.forEach((r, i) => { const t0 = r.t != null ? r.t : 0.3 + i * 0.5; ev.push({ t: t0, type: 'swish' }); for (let t = t0 + 0.2; t < t0 + 0.9; t += 0.075) ev.push({ t, type: 'tick' }); }); if ((c.captionT ?? c.captionAt) != null) ev.push({ t: c.captionT ?? c.captionAt, type: 'pop' }); break;
    case 'tactic': (c.moves || []).forEach(m => { ev.push({ t: m.t || 0, type: m.kind === 'shot' ? 'whoosh' : 'swipe' }); if (m.kind === 'shot') ev.push({ t: (m.t || 0) + (m.dur || 0.7), type: 'impact' }); }); break;
    case 'stack': c.items.forEach(it => { ev.push({ t: it.t || 0, type: 'pop' }); for (let t = (it.t || 0); t < (it.t || 0) + 0.6; t += 0.075) ev.push({ t, type: 'tick' }); }); break;
    case 'shotmap': c.shots.forEach((sh, i) => ev.push({ t: sh.t != null ? sh.t : (c.step || 0.12) * i, type: 'pop' })); if (c.blockedT != null) ev.push({ t: c.blockedT, type: 'swish' }); break;
    case 'vehicle': ev.push({ t: 0, type: 'whoosh' }, { t: (c.dur || 1.6) - 0.1, type: 'impact' }); break;
    case 'flytext': ev.push({ t: 0, type: 'whoosh' }); if (c.mode !== 'through' && c.settle !== false) ev.push({ t: c.dur || 0.7, type: 'impact' }); break;
    case 'rain': {
      for (const g of c.groups) for (let j = 0; j < g.n; j += Math.max(1, Math.ceil(g.n / 30))) ev.push({ t: (g.t || 0) + (g.n > 1 ? j / (g.n - 1) : 0) * (g.dur || 1.6) + 0.45, type: 'tick' });
      if (c.emptyT != null) ev.push({ t: c.emptyT, type: 'pop' });
      break;
    }
    case 'pen': c.strokes.forEach(s => ev.push({ t: s.t || 0, type: 'swipe' })); break;
    case 'balls': for (let i = 0; i < c.n; i++) ev.push({ t: 0.3 + i * (c.step || 0.12), type: 'pop' }); break;
    case 'ruler': (c.markers || []).forEach((m, i) => ev.push({ t: 0.8 + i * 0.5, type: 'pop' })); if (c.bracket) ev.push({ t: 0.8 + (c.markers || []).length * 0.5, type: 'swipe' }); break;
    case 'trophies': c.items.forEach((it, i) => ev.push({ t: 0.2 + (c.rise || 0.9) + i * (c.stagger != null ? c.stagger : 0.5), type: 'impact' })); break;
    case 'meter': ticks(0.4, (c.countDur || 2.2) * 0.85); ev.push({ t: 0.4 + (c.countDur || 2.2), type: 'impact' }); break;
    default: if (CARDS[c.type] && CARDS[c.type].events) ev.push(...CARDS[c.type].events(c)); break;   // cards defined in fx.js carry their own cues
    case 'dots': {
      const n = c.states ? c.states.length : c.n;
      // pre-filled dots make no sound, and a long row of dots is a short roll of pops (at most ~1.4s), never a long drumbeat
      const m = n - (c.filled || 0), stp = Math.min(c.step || 0.17, 1.4 / Math.max(1, m));
      for (let i = 0; i < m; i++) ev.push({ t: 0.4 + i * stp, type: 'pop' });
      break;
    }
  }
  ev.unshift({ t: 0.05, type: 'swipe' });
  return ev;
}

// ---------- timeline ----------
function wordsOf(s) { return String(s || '').trim().split(/\s+/).filter(Boolean).length; }
window.loadSpec = async function (spec) {
  S.spec = spec;
  S.accent = spec.accent || S.accent;
  await Promise.all([document.fonts.load('700 80px Inter'), document.fonts.load('800 80px Inter'),
    document.fonts.load('500 24px Mono'), document.fonts.load('700 24px Mono'), document.fonts.load('40px Marker')]);
  let t = 0, prev = null;
  S.beats = spec.beats.map((b, i) => {
    const B = { ...b };
    B.dur = b.duration || Math.max(2.4, wordsOf(b.vo) / 2.7 + 0.7);
    if (i === spec.beats.length - 1) B.dur += spec.tail != null ? spec.tail : 0.8;
    B.start = t; t += B.dur;
    B.sceneObj = b.scene || (prev ? prev.sceneObj : { type: 'stadium' });
    B.world = B.sceneObj.type === 'world3d' ? b.world : B.sceneObj.type === 'stadium' || B.sceneObj.type === 'booth' ? buildWorld(B.sceneObj) : null;
    if (B.sceneObj.type === 'stage') buildStage(B.sceneObj);
    if (b.split) B.splitWorld = buildWorld(b.split.scene);
    if (b.players === undefined && prev) { B.playersArr = prev.playersArr; B.playersStart = prev.playersStart; }
    else { B.playersArr = b.players || []; B.playersStart = B.start - (b.timeShift || 0); }   // timeShift: start the action part-way through (replays)
    B.kickerText = b.kicker !== undefined ? b.kicker : (prev ? prev.kickerText : '');
    B.cards = [];
    for (const c of b.card == null ? [] : Array.isArray(b.card) ? b.card : [b.card]) {
      if (c === 'same') { if (prev) B.cards.push(...prev.cards); }
      else {
        const pb = prev && c.id && prev.cards.find(x => x.obj.id === c.id);
        // same id, not a board: it simply stays on screen as it was (boards flip their changed cells instead)
        if (pb && c.type !== 'board') { B.cards.push(pb); continue; }
        if (pb) c._prev = pb.obj;
        // beat 1 is the hook: its cards are already in on frame 1 (the frame people see while scrolling)
        const delay = (c.delay != null ? c.delay : (i === 0 ? -0.45 : 0.3)) - (c.noShift ? 0 : (b.timeShift || 0));
        B.cards.push({ obj: c, start: pb ? B.start : B.start + delay });
      }
    }
    if (b.confetti) { B.confettiStart = prev && prev.confetti ? prev.confettiStart : B.start + (b.confettiDelay || 0); }
    prev = B;
    return B;
  });
  await prepWorld3D(spec, S.beats);   // loads three.js only when a beat uses a "world3d" scene
  // short, subtle end screen after the last beat
  // the hook always opens with a burst of speed lines on frame 0 (unless the beat sets its own)
  if (S.beats[0] && !S.beats[0].speedlines && spec.hookZoom !== false) S.beats[0].speedlines = [{ t: 0, dur: 0.8, amount: 0.5 }];
  S.outro = spec.outro === false ? null : { start: t, dur: spec.outroDur || 1.8 };
  if (S.outro) t += S.outro.dur;
  S.dur = t;
  S.events = [];
  if (S.outro) S.events.push({ t: S.outro.start, type: 'swipe' }, { t: S.outro.start + 0.45, type: 'pop' });
  if (S.outro && spec.outroVo) S.events.push({ t: S.outro.start + 1.15, type: 'tick' });
  S.beats.forEach((b, i) => {
    if (i > 0 && (b.cut || b.headline !== S.beats[i - 1].headline)) S.events.push({ t: Math.max(0, b.start - 0.12), type: b.cut ? 'whoosh' : 'swish' });
    for (const it of b.cards) {
      if (i > 0 && S.beats[i - 1].cards.includes(it)) continue;
      // a card's sounds never run past the shot it is on screen in (user: an effect overlapped the next scene)
      let endJ = i + 1; while (endJ < S.beats.length && S.beats[endJ].cards.includes(it)) endJ++;
      const cardEnd = endJ < S.beats.length ? S.beats[endJ].start : S.dur;
      for (const e of cardEvents(it.obj)) if (it.start + e.t < cardEnd - 0.05) S.events.push({ t: it.start + e.t, type: e.type });
    }
    if (b.confetti && !(i > 0 && S.beats[i - 1].confetti)) S.events.push({ t: b.confettiStart, type: 'crowd' });
  });
  // real saves: time each keeper's dive so the ball meets his gloves at full stretch, then he lands holding it
  S.beats.forEach(b => {
    for (const it of b.cards) {
      const c = it.obj, kp = c.type === 'ballpath' && c.saveBy != null && b.playersArr && b.playersArr[c.saveBy];
      if (!kp || kp._autoDive === it) continue;
      const dur = kp.actionDur || (ACTIONS[kp.action] || { dur: 0.95 }).dur;
      kp.actionDelay = +(it.start + (c.dur || 1.6) - b.playersStart - 0.7 * dur).toFixed(3); kp._autoDive = it;
    }
  });
  S.goals = [];
  S.beats.forEach((b, i) => {
    for (const it of b.cards) {
      const c = it.obj;
      if (c.type === 'ballpath' && c.world && c.flash !== false && !(i > 0 && S.beats[i - 1].cards.includes(it))) {
        S.goals.push({ t: it.start + (c.dur || 1.6), p: c.points[2] });
        S.events.push({ t: it.start + (c.dur || 1.6) + 0.05, type: 'impact' });
      }
    }
    for (const p of b.punch || []) S.events.push({ t: b.start + p.t, type: 'whoosh' });
    if (b.freeze != null) S.events.push({ t: b.start + b.freeze, type: 'impact' });
    for (const g of b.glitch || []) S.events.push({ t: b.start + (g.t || 0), type: 'glitch' });
    if ((b.transition === 'shatter' || b.shatter) && i > 0) S.events.push({ t: b.start, type: 'glass' });
    if (b.transition === 'sweep' && i > 0) S.events.push({ t: b.start, type: 'whoosh' });
    if (b.crackT != null) S.events.push({ t: b.start + b.crackT, type: 'impact' });
    if (b.transition === 'tv') { const tv = b.tv || {}, d = tv.dur || 1.0, t0 = tv.diveT != null ? tv.diveT : Math.max(0.4, b.dur - d - 0.2); S.events.push({ t: b.start + t0, type: 'whoosh' }, { t: b.start + t0 + d * 0.85, type: 'pop' }); }
    for (const p of b.playersArr || []) {   // a player breaking into pixels (or building back up)
      if (p.vanishDelay != null && b.playersStart + p.vanishDelay >= b.start) S.events.push({ t: b.playersStart + p.vanishDelay, type: 'glitch' }, { t: b.playersStart + p.vanishDelay + 0.3, type: 'swish' });
      if (p.appearDelay != null && b.playersStart + p.appearDelay >= b.start) S.events.push({ t: b.playersStart + p.appearDelay, type: 'glitch' }, { t: b.playersStart + p.appearDelay + 1.1, type: 'pop' });
    }
    for (const p of b.playersArr || []) if (p.action === 'kick' && p.actionDelay != null && b.playersStart === b.start) S.events.push({ t: b.start + p.actionDelay + 0.42 * (p.actionDur || 1), type: 'pop' });
    for (const p of b.playersArr || []) for (const a of p.actions || []) if (a.action === 'kick' && a.delay != null && b.playersStart === b.start) S.events.push({ t: b.start + a.delay + 0.42 * (a.dur || ACTIONS.kick.dur), type: 'pop' });
  });
  S.beats.forEach(b => { if (b.sceneObj.type === 'world3d') S.events.push(...W3.events(b)); });
  // hype (default on; spec or beat "hype": false to turn off): every goal-bound shot in a stadium gets a run-up, a punch-in at the strike,
  // speed lines, a camera that follows the ball and a shake when it hits the net. Hand-made punch/shake on the beat are kept.
  S.beats.forEach((b, i) => {
    if (spec.hype === false || b.hype === false || !b.world || b.sceneObj.type !== 'stadium' || b.orbit) return;
    const shots = b.cards.filter(it => it.obj.type === 'ballpath' && it.obj.world && it.obj.flash !== false && it.obj.saveBy == null && it.start >= b.start - 0.05);
    if (!shots.length) return;
    b._hype = true; if (!b.flashes) b.flashes = 8;   // phone flashes in the stands
    const it = shots[shots.length - 1], c = it.obj, t0 = it.start - b.start, dur = c.dur || 1.6;
    if (shots.length === 1) b._follow = { t: t0, dur, pts: c.points, slowmo: c.slowmo, amount: b.follow != null ? b.follow : 0.6 };
    b.punch = (b.punch || []).concat(shots.map(s => ({ t: s.start - b.start - 0.04, amount: 0.13, dur: Math.min(1.4, (s.obj.dur || 1.6) + 0.7) })));
    b.shake = (b.shake || []).concat(shots.map(s => ({ t: s.start - b.start + (s.obj.dur || 1.6), amount: 20 })));
    b.speedlines = (b.speedlines || []).concat(shots.map(s => ({ t: s.start - b.start - 0.05, dur: 0.7, amount: 0.4 })));
    for (const s of shots) S.events.push({ t: s.start - 0.04, type: 'whoosh' });
  });
  S.events = S.events.filter(e => e.t < S.dur);
  return window.getInfo();
};
window.getInfo = () => ({
  duration: S.dur,
  events: S.events,
  beats: S.beats.map((b, i) => ({ start: b.start, dur: b.dur, headline: b.headline,   // cut: a hard cut starts here (a beat that glides on in the same scene is not a new shot)
    cut: i === 0 || !!b.cut || !!b.transition || (b.scene != null && JSON.stringify(b.scene) !== JSON.stringify(S.beats[i - 1].sceneObj)) })),
  scenes: S.beats.map(b => b.sceneObj.type),
});
function beatIdx(t) {
  for (let i = S.beats.length - 1; i >= 0; i--) if (t >= S.beats[i].start) return i;
  return 0;
}

// ---------- frame ----------
// Blur is done on a quarter-size copy and scaled back up: far cheaper than a full-size canvas filter.
const Q = 4, bgc = document.createElement('canvas');
bgc.width = W / Q; bgc.height = H / Q;
const bgx = bgc.getContext('2d');
// Polaroid flashback: the new scene starts as a tilted, sepia instant photo and grows to fill the frame.
const fullc = document.createElement('canvas');
fullc.width = W; fullc.height = H;
function polaroid(lt, label) {
  const k = ease(pr(lt, 0.25, 0.9));
  if (k >= 1) return;
  const fx = fullc.getContext('2d');
  fx.clearRect(0, 0, W, H); fx.drawImage(cv, 0, 0);
  ctx.fillStyle = '#0b0c10'; ctx.fillRect(0, 0, W, H);
  const s = lerp(0.6, 1.0, k), pw = W * s, ph = H * 0.72 * s + (H * 0.28 * s) * k;
  ctx.save();
  ctx.translate(W / 2, H * 0.5); ctx.rotate(lerp(-0.09, 0, k));
  const bw = lerp(30, 0, k), bb = lerp(150, 0, k);
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 50;
  ctx.fillStyle = '#f6f3ea'; ctx.fillRect(-pw / 2 - bw, -ph / 2 - bw, pw + bw * 2, ph + bw + bb);
  ctx.shadowBlur = 0;
  ctx.filter = `sepia(${((1 - k) * 0.85).toFixed(2)}) contrast(${(1 + (1 - k) * 0.1).toFixed(2)})`;
  const sh = Math.min(H, W * ph / pw);
  ctx.drawImage(fullc, 0, (H - sh) / 2, W, sh, -pw / 2, -ph / 2, pw, ph);
  ctx.filter = 'none';
  if (label && k < 0.6) {
    ctx.globalAlpha = 1 - k / 0.6;
    font(400, 72, 'Marker', '1px'); ctx.fillStyle = '#2b2b33'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(label, 0, ph / 2 + bb / 2);
  }
  ctx.restore();
}

// Punch-ins (quick zoom towards a point, e.g. on a kick) and impact shake, applied to the scene only.
function cameraFX(b, lt, hook) {
  let s = 1, cx = W / 2, cy = H * 0.58, dx = 0, dy = 0;
  if (hook && S.spec.hookZoom !== false) s = 1 + 0.14 * (1 - eOut(pr(lt, 0, 0.9)));   // the video opens mid-move: a zoom-out burst from frame 0
  for (const p of b.punch || []) {
    const r = lt - p.t, d = p.dur || 1.2;
    if (r < 0 || r > d) continue;
    const k = r < 0.14 ? eOut(r / 0.14) : r > d - 0.35 ? ease((d - r) / 0.35) : 1;
    s = Math.max(s, 1 + (p.amount || 0.25) * k);
    if (p.anchor != null && S.anchors[p.anchor]) { const a = S.anchors[p.anchor]; cx = a.x; cy = a.y - a.u * 0.5; }
    else { cx = p.x != null ? p.x : cx; cy = p.y != null ? p.y : cy; }
  }
  for (const sh of b.shake || []) {
    const r = lt - sh.t;
    if (r < 0 || r > 0.45) continue;
    const a = (sh.amount || 18) * (1 - r / 0.45);
    dx += Math.sin(r * 90) * a; dy += Math.cos(r * 73) * a * 0.7;
  }
  if (s === 1 && dx === 0 && dy === 0) return;
  const fx = fullc.getContext('2d');
  fx.clearRect(0, 0, W, H); fx.drawImage(cv, 0, 0);
  ctx.save();
  ctx.translate(cx + dx, cy + dy); ctx.scale(s, s); ctx.translate(-cx, -cy);
  ctx.drawImage(fullc, 0, 0);
  ctx.restore();
}

// Out-of-focus fans in the foreground: gives stadium shots depth.
function drawFans(t, scene) {
  const R = rng(77), cols = scene.crowd || ['#1d4fb8'];
  bgx.clearRect(0, 0, W / Q, H / Q);
  bgx.save(); bgx.scale(1 / Q, 1 / Q);
  const main = ctx;
  ctx = bgx; // draw the fans at quarter size, then upscale: they come out soft
  for (let row = 0; row < 3; row++) {
    const base = H * (0.9 + row * 0.05), r = 44 + row * 14, n = 8 - row;
    for (let k = 0; k < n + 1; k++) {
      const x = (k + R() * 0.6 - 0.3) * W / n, ph = R() * 6.28;
      const y = base + Math.sin(t * 1.3 + ph) * 4 + R() * 20;
      const c = R() < 0.35 ? shade(cols[Math.floor(R() * cols.length)], -0.7) : '#0b0e14';
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      rrect(x - r * 1.7, y + r * 0.8, r * 3.4, r * 3, r); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
  }
  bgx.restore();
  ctx = main;
  ctx.save(); ctx.globalAlpha = 0.95; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bgc, 0, 0, W, H);
  ctx.restore();
}
// Split screen: the beat's own scene fills the left half and "split": {scene, players, camera, camFrom, move, lights} the right,
// each with its own stadium, crowd, camera and lighting, divided by a glowing diagonal. Each half is centred on its camera's target.
// "split.at" (a phrase) slides the right half in on that word; without it both halves are there from the first frame.
let splitA = null, splitB = null;
function drawSplit(b, ts, lts, lt) {
  const sp = b.split;
  if (!splitA) { splitA = document.createElement('canvas'); splitB = document.createElement('canvas'); for (const c of [splitA, splitB]) { c.width = W; c.height = H; } }
  const ax = splitA.getContext('2d'), bx = splitB.getContext('2d'), AL = S.auditList, nA = AL ? AL.length : 0;   // text drawn so far = the left half's labels
  ax.clearRect(0, 0, W, H); ax.drawImage(cv, 0, 0);
  const to = camPreset(sp.camera), from = camPreset(sp.camFrom || sp.camera), k = pr(lts, 0, sp.move || b.dur);
  const cam = mkCam(lerp3(from.pos, to.pos, k), lerp3(from.tgt, to.tgt, k));
  S.cam = cam; ctx.clearRect(0, 0, W, H);
  drawSky(sp.scene); drawPitch(cam, sp.scene); drawStadium(cam, ts, b.splitWorld); drawGoals(cam);
  drawPlayers(cam, ts - b.playersStart, sp.players || []);
  if (sp.lights != null && sp.lights < 1) { ctx.fillStyle = `rgba(4,6,10,${(1 - sp.lights) * 0.8})`; ctx.fillRect(0, 0, W, H); }
  bx.clearRect(0, 0, W, H); bx.drawImage(cv, 0, 0);
  const inK = sp.t != null ? eOut(pr(lt, sp.t, 0.45)) : 1, lean = sp.lean != null ? sp.lean : 70, mid = lerp(W + lean + 10, W / 2, inK);
  if (AL) {   // the audit saw both halves' labels where they were drawn, before each half is shifted into place: move them with their half
    const dA = lerp(0, -W / 4, inK), dB = mid - W / 2 + W / 4;
    AL.forEach((e, j) => { const d = j < nA ? dA : dB; e.x0 += d; e.x1 += d; });
  }
  ctx.clearRect(0, 0, W, H);
  ctx.save(); ctx.translate(lerp(0, -W / 4, inK), 0); ctx.drawImage(splitA, 0, 0); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.moveTo(mid + lean, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(mid - lean, H); ctx.closePath(); ctx.clip();
  ctx.translate(mid - W / 2 + W / 4, 0); ctx.drawImage(splitB, 0, 0); ctx.restore();
  ctx.save(); ctx.strokeStyle = '#fff'; ctx.shadowColor = sp.glow || '#ffffff'; ctx.shadowBlur = 30; ctx.lineWidth = 8 + 2 * Math.sin(lt * 5);
  ctx.beginPath(); ctx.moveTo(mid + lean, -10); ctx.lineTo(mid - lean, H + 10); ctx.stroke(); ctx.restore();
}
// Whip-pan transition: the new scene whips in sideways with a motion smear (beat "transition": "whip", "whipDir": 1|-1).
function whipPan(lt, dir) {
  const d = 0.34; if (lt >= d) return;
  const k = eOut(lt / d), off = (1 - k) * W * 0.9 * (dir || 1), fx = fullc.getContext('2d');
  fx.clearRect(0, 0, W, H); fx.drawImage(cv, 0, 0);
  ctx.save(); ctx.fillStyle = '#05070b'; ctx.fillRect(0, 0, W, H);
  for (let j = 7; j >= 0; j--) { ctx.globalAlpha = j === 0 ? 1 : 0.22; ctx.drawImage(fullc, off * (1 + j * 0.16), 0); if (j) ctx.drawImage(fullc, off * (1 + j * 0.16) - Math.sign(off || 1) * W, 0); }
  ctx.restore();
}
function renderAt(t) {
  const i = beatIdx(t), b = S.beats[i], lt = t - b.start, next = S.beats[i + 1];
  if ((b.transition === 'shatter' || b.shatter) && i > 0 && lt < SHATTER_DUR && !b._oldFrame) shatterPrep(i);   // the previous picture, kept to break into shards (fx.js)
  if (b.transition === 'sweep' && i > 0 && lt < SWEEP_DUR && !b._oldFrame) shatterPrep(i);   // ...or to be wiped away by a bar of light (world3d_sets.js)
  const scene = b.sceneObj;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  // freeze frame: from b.freeze (s into the beat) the scene stops (camera, players, ball, crowd) while cards keep animating
  const fz = b.freeze != null && lt > b.freeze ? b.freeze : null;
  const ts = fz != null ? b.start + fz : t, lts = fz != null ? fz : lt;
  S.anchors = []; S.cam = null; S.cur = b; S.t = ts; S.owner = 'scene';
  if (scene.type === 'stage') drawStage(ts, b, stageCamAt(i, lts), ts - b.playersStart);
  else if (scene.type === 'booth') {   // slow push-in toward the desk so the booth never sits still (zoomFrom/zoom override)
    const z = lerp(b.zoomFrom != null ? b.zoomFrom : 1, b.zoom != null ? b.zoom : 1.15, pr(lts, 0, b.dur));   // linear, so the end of the beat keeps moving
    ctx.save(); ctx.translate(W / 2, H * 0.55); ctx.scale(z, z); ctx.translate(-W / 2, -H * 0.55);
    drawBooth(ts, b, ts - b.playersStart); ctx.restore();
  }
  else if (scene.type === 'studio') drawStudio(ts, scene);
  else if (scene.type === 'toy') drawToyScene(ts, b, i, lts);   // one-off toy/clay look (toy.js)
  else if (scene.type === 'world3d') { drawWorld3D(ctx, b, lts); if (!b.world.noTags) W3.drawTags(b, lts); }   // real 3D (world3d.js, world3d_sets.js)
  else {
    const c = camInBeat(i, lts), cam = mkCam(c.pos, c.tgt);
    S.cam = cam;
    drawSky(scene);
    drawPitch(cam, scene);
    drawStadium(cam, ts, b.world);
    drawGoals(cam);
    drawPlayers(cam, ts - b.playersStart, b.playersArr);
    if (b.split) drawSplit(b, ts, lts, lt);
  }
  if (b.punch || b.shake || i === 0) cameraFX(b, lts, i === 0);
  S.t = t;
  if (b.freeze != null && lt > b.freeze) {   // drain the colour and flash white, like a paused broadcast
    const k = pr(lt, b.freeze, 0.3), fx = fullc.getContext('2d');
    fx.clearRect(0, 0, W, H); fx.drawImage(cv, 0, 0);
    const z = 1 + 0.05 * (lt - b.freeze);   // slow push-in on the frozen frame so it never sits still
    ctx.save(); ctx.globalAlpha = 1; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
    ctx.filter = k < 1 ? 'none' : 'grayscale(1) contrast(1.15) brightness(0.8)'; ctx.drawImage(fullc, 0, 0);
    if (k < 1) { ctx.globalAlpha = k; ctx.filter = 'grayscale(1) contrast(1.15) brightness(0.8)'; ctx.drawImage(fullc, 0, 0); }
    ctx.restore();
    const fl = 1 - pr(lt, b.freeze, 0.35);
    if (fl > 0) { ctx.fillStyle = `rgba(255,255,255,${0.55 * fl})`; ctx.fillRect(0, 0, W, H); }
  }
  if (b.letterbox) {   // cinematic bars (drone replays, big moments)
    const k = eOut(pr(lt, 0, 0.4)), hb = 150 * k;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, hb); ctx.fillRect(0, H - hb, W, hb);
    if (b.replayTag) {
      ctx.save(); ctx.globalAlpha = k * (0.75 + 0.25 * Math.sin(lt * 5));
      ctx.fillStyle = '#d6283b'; ctx.beginPath(); ctx.arc(W - 250, H - hb - 46, 11, 0, 7); ctx.fill();
      font(800, 30, 'Mono', '5px'); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(b.replayTag, W - 228, H - hb - 44);
      ctx.restore();
    }
  }
  if (b.speedlines) drawSpeedlines(b, lt);
  if (b.flashes) {   // phone and camera flashes popping across the stands (big moments, celebrations)
    const n = typeof b.flashes === 'number' ? b.flashes : 14, slot = Math.floor(t / 0.09);
    for (let k = 0; k < 3; k++) {
      const R = rng((slot - k) * 7 + 3);
      for (let i = 0; i < n; i++) {
        const x = R() * W, y = H * (0.36 + R() * 0.24), age = (t - (slot - k) * 0.09) / 0.27;
        if (R() > 0.45 || age > 1) continue;
        const a = (1 - age) * 0.9, r = 10 + R() * 22;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 2.2);
        g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.3, `rgba(255,250,235,${a * 0.5})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g; ctx.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
      }
    }
  }
  if (scene.type === 'stadium' && b.fans) drawFans(t, scene);
  if (b.transition === 'polaroid' && lt < 1.2) polaroid(lt, b.polaroidLabel);
  if (b.transition === 'vhs') vhsRewind(lt, b.vhsLabel, b.vhsDur || 1.6);
  if (b.transition === 'whip') whipPan(lt, b.whipDir);
  if (b.transition === 'tv') tvFX(b, lt);   // a living-room TV, then the camera dives through the screen (fx.js)
  const blend = (key, def) => {
    const p = S.beats[i - 1], cur = b[key] != null ? b[key] : def;
    const from = p && !b.cut && p[key] != null ? p[key] : (p && !b.cut ? def : cur);
    return lerp(from, cur, ease(pr(lt, 0, 0.6)));
  };
  const lights = blend('lights', 1), focus = blend('focus', 0);
  if (lights < 1) {
    ctx.fillStyle = `rgba(4,6,10,${(1 - lights) * 0.8})`; ctx.fillRect(0, 0, W, H);
    const hz = ctx.createRadialGradient(W / 2, H * 0.52, 0, W / 2, H * 0.52, W);
    hz.addColorStop(0, `rgba(140,160,190,${(1 - lights) * 0.1})`); hz.addColorStop(1, 'rgba(140,160,190,0)');
    ctx.fillStyle = hz; ctx.fillRect(0, 0, W, H);
  }
  if (focus > 0.01) {
    bgx.clearRect(0, 0, W / Q, H / Q);
    bgx.filter = `blur(${(focus * 2.5).toFixed(2)}px)`;
    bgx.drawImage(cv, 0, 0, W / Q, H / Q);
    bgx.filter = 'none';
    ctx.save(); ctx.imageSmoothingQuality = 'high';
    ctx.globalAlpha = Math.min(1, focus * 2.5);
    ctx.drawImage(bgc, 0, 0, W, H);
    ctx.restore();
    ctx.fillStyle = `rgba(0,0,0,${(focus * 0.45).toFixed(3)})`; ctx.fillRect(0, 0, W, H);
  }
  if (b.confetti && t >= b.confettiStart) drawConfetti(t - b.confettiStart, b.confettiColors || [S.accent, '#ffffff', ...(scene.crowd || [])], 11);

  // legibility overlays
  const tc = scene.type === 'stage' ? '16,6,8' : '8,10,15';
  let g = ctx.createLinearGradient(0, 0, 0, H * 0.4);
  const lk = scene.type === 'world3d' ? 0.6 : 1;   // the 3D sky stays visible behind the headline
  g.addColorStop(0, `rgba(${tc},${0.92 * lk})`); g.addColorStop(0.6, `rgba(${tc},${0.55 * lk})`); g.addColorStop(1, `rgba(${tc},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.4);
  g = ctx.createRadialGradient(W / 2, H * 0.55, W * 0.45, W / 2, H * 0.55, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${scene.type === 'world3d' ? 0.3 : 0.55})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // cards
  S.hlBottom = !S.spec.captions && b.headline ? HL.y + (layoutHL(b.headline).length - 1) * HL.lh + 24 : null;
  const hold = next && (next.transition === 'shatter' || next.shatter || next.transition === 'sweep');   // the next beat breaks or wipes this picture away whole, so nothing fades out first (it used to vanish, then pop back)
  for (const it of b.cards) {
    const ct = t - it.start;
    if (ct < 0) continue;
    if (it.obj.hideT != null && ct >= it.obj.hideT) continue;   // any card can vanish on a word (hideAt)
    const fn = CARDS[it.obj.type];
    if (it.obj.type === 'ball' || it.obj.type === 'vehicle' || (it.obj.type === 'ballpath' && it.obj.world)) continue; // drawn with the players
    const cont = next && it.obj.id && next.cards.some(n => n.obj.id === it.obj.id);
    const leaving = next && !hold && !next.cards.includes(it) && !cont;
    const ek = leaving ? pr(lt, b.dur - 0.45, 0.45) : 0;
    const outA = leaving && !fn.selfExit ? 1 - pr(lt, b.dur - 0.25, 0.25) : 1;
    const inA = fn.selfExit || it.obj._prev ? 1 : eOut(pr(ct, 0, 0.45));
    ctx.save();
    ctx.globalAlpha = (fn.noSlide ? 1 : inA) * outA;
    if (!fn.selfExit && !fn.noSlide) {
      const sc = 0.94 + 0.06 * inA, cy0 = cardY(it.obj);
      ctx.translate(W / 2, cy0 + (1 - inA) * 60); ctx.scale(sc, sc); ctx.translate(-W / 2, -cy0);
    }
    S.owner = 'card ' + it.obj.type + ' #' + b.cards.indexOf(it);
    if (it.obj.type === 'flytext' && (it.obj.settle === false || it.obj.mode === 'through')) S.owner += ' pass';   // meant to cross the edges: the audit skips its cut-off
    const tf = ctx.getTransform(), ga = ctx.globalAlpha;
    fn(it.obj, ct, W / 2 + (it.obj.shiftX || 0), cardY(it.obj), ek);
    ctx.restore();
    if (S.auditList && !['simhud', 'rain', 'flytext', 'comments', 'pen', 'crown'].includes(it.obj.type) && ga > 0.2) auditCardBox(it, fn, ct, tf, ek);   // moving or full-frame cards may pass the headline   // the card's whole drawn area, for the headline check
  }

  if (b.glitch) drawGlitch(b, lt);
  // header
  S.owner = 'brand';
  drawBrand();
  const prevB = S.beats[i - 1];
  const kChanged = !prevB || prevB.kickerText !== b.kickerText;
  const kOut = next && !hold && next.kickerText !== b.kickerText ? pr(lt, b.dur - 0.22, 0.22) : 0;
  // beat 1 is the hook: kicker and headline are fully visible from frame 1
  S.owner = 'headline';
  drawKicker(b.kickerText, (kChanged && i > 0 ? eOut(pr(lt, 0, 0.4)) : 1) * (1 - kOut));
  const hChanged = i > 0 && prevB.headline !== b.headline;
  const hOut = next && !hold && next.headline !== b.headline ? lt - (b.dur - 0.22) : null;
  if (S.spec.captions) drawCaptions(t);   // word-by-word captions take the headline's place
  else if (b.headline) drawHeadline(b.headline, hChanged ? lt : 99, hOut != null && hOut >= 0 ? hOut : null, b.accent, i === 0 && b.hookWords ? t : null);
  S.owner = 'outro';
  if (S.outro && t >= S.outro.start) drawOutro(t - S.outro.start);
  if (b.crackT != null && lt >= b.crackT) crackFX(b, i, lt - b.crackT);   // the picture cracks on a word, before a shatter into the next beat (fx.js)
  if (b.transition === 'sweep' && i > 0) sweepFX(b, lt);   // a bar of golden light wipes the old picture away
  if (b.transition === 'shatter' || b.shatter) shatterFX(b, lt);   // shards of the old picture fall away over the new frame (fx.js)

  ctx.restore();
}

// End screen: the last shot softly blurs and darkens, and a small brand card fades in.
function drawOutro(ot) {
  if (typeof toyOn === 'function' && toyOn()) return drawToyOutro(ot);
  const k = ease(pr(ot, 0, 0.6));
  bgx.clearRect(0, 0, W / Q, H / Q);
  bgx.filter = 'blur(2.5px)';
  bgx.drawImage(cv, 0, 0, W / Q, H / Q);
  bgx.filter = 'none';
  ctx.save();
  ctx.globalAlpha = k; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bgc, 0, 0, W, H);
  ctx.globalAlpha = 1;
  ctx.fillStyle = `rgba(6,8,12,${0.62 * k})`; ctx.fillRect(0, 0, W, H);
  const a = eOut(pr(ot, 0.35, 0.5)), y = H * 0.47 + (1 - a) * 24;
  ctx.globalAlpha = a;
  if ((S.spec.brandStyle || 'shirt') === 'shirt') drawBrandShirt(W / 2, y - 86, 120);
  else {
    rrect(W / 2 - 44, y - 130, 88, 88, 22); ctx.fillStyle = S.accent; ctx.fill();
    ctx.fillStyle = '#0d1016'; ctx.beginPath(); ctx.arc(W / 2, y - 86, 20, 0, 7); ctx.fill();
    ctx.fillStyle = S.accent; ctx.beginPath(); ctx.arc(W / 2, y - 86, 7, 0, 7); ctx.fill();
  }
  font(800, 58, 'Inter', '-1px'); ctx.fillStyle = '#f4f2ec'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(S.spec.brand || 'theo6k', W / 2, y + 20);
  font(500, 22, 'Mono', '6px'); ctx.fillStyle = '#9aa1ad';
  ctx.fillText((S.spec.outroText || 'Follow for more football stories').toUpperCase(), W / 2, y + 72);
  ctx.fillStyle = S.accent; ctx.fillRect(W / 2 - 40 * a, y + 100, 80 * a, 3);
  // spec "outroVo" (the voice says "Follow for more." here): a follow button pops up with the words and gets tapped
  if (S.spec.outroVo) {
    const pk = eBack(pr(ot, 0.45, 0.4)), tap = pr(ot, 1.1, 0.25), done = ot >= 1.22, sc = pk * (1 - 0.08 * Math.sin(Math.PI * tap));
    if (pk > 0) {
      ctx.save(); ctx.translate(W / 2, y + 190); ctx.scale(sc, sc); ctx.globalAlpha = Math.min(1, pk * 1.5);
      const label = done ? '\u2713  FOLLOWING' : '+  FOLLOW'; font(800, 40, 'Inter', '2px'); const bw = ctx.measureText(label).width + 90;
      ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8;
      rrect(-bw / 2, -42, bw, 84, 42); ctx.fillStyle = done ? '#1b2029' : S.accent; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowOffsetX = ctx.shadowOffsetY = 0;
      if (done) { ctx.strokeStyle = S.accent; ctx.lineWidth = 3; ctx.stroke(); }
      ctx.fillStyle = done ? '#f4f2ec' : '#0d1016'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, 0, 3);
      ctx.restore();
    }
  }
  ctx.restore();
}

// Layout audit (engine/check.py): while a frame renders, every piece of text drawn on the main canvas is recorded with its on-screen box and owner
// (headline, a card, a player's label...), so the check can flag text cut off at an edge and text from different owners colliding.
(function () {
  const P = CanvasRenderingContext2D.prototype;
  for (const fn of ['fillText', 'strokeText']) {
    const orig = P[fn];
    P[fn] = function (text, x, y, mw) {
      if (S.auditList && this.canvas === cv && text != null && String(text).trim() && this.globalAlpha > 0.2) {
        const m = this.measureText(String(text)), T = this.getTransform();
        const xs = [x - m.actualBoundingBoxLeft, x + m.actualBoundingBoxRight], ys = [y - m.actualBoundingBoxAscent, y + m.actualBoundingBoxDescent];
        const pts = []; for (const px of xs) for (const py of ys) pts.push([T.a * px + T.c * py + T.e, T.b * px + T.d * py + T.f]);
        const bx = pts.map(p => p[0]), by = pts.map(p => p[1]);
        S.auditList.push({ owner: S.owner || '?', text: String(text).slice(0, 40), x0: Math.min(...bx), x1: Math.max(...bx), y0: Math.min(...by), y1: Math.max(...by), a: this.globalAlpha, rot: Math.abs(T.b) > 0.03 });
      }
      return orig.call(this, text, x, y, mw);
    };
  }
})();
let probeCv = null;
function auditCardBox(it, fn, ct, tf, ek) {   // draw the card again on a quarter-size probe canvas and record the box of its visible pixels
  const Q4 = 0.25, w = W * Q4, h = H * Q4;
  if (!probeCv) { probeCv = document.createElement('canvas'); probeCv.width = w; probeCv.height = h; }
  const px = probeCv.getContext('2d', { willReadFrequently: true }), keep = ctx, list = S.auditList;
  px.setTransform(1, 0, 0, 1, 0, 0); px.clearRect(0, 0, w, h); px.globalAlpha = 1;
  px.setTransform(Q4 * tf.a, Q4 * tf.b, Q4 * tf.c, Q4 * tf.d, Q4 * tf.e, Q4 * tf.f);
  ctx = px; S.auditList = null;
  try { ctx.save(); fn(it.obj, ct, W / 2 + (it.obj.shiftX || 0), cardY(it.obj), ek); ctx.restore(); } catch (e) {} finally { ctx = keep; S.auditList = list; }
  const d = px.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 >= 0) list.push({ owner: S.owner, box: true, text: '[' + it.obj.type + ' card]', x0: x0 / Q4, x1: (x1 + 1) / Q4, y0: y0 / Q4, y1: (y1 + 1) / Q4, a: 1 });
}
window.audit = function (t) {
  S.auditList = []; S.auditEdges = null;
  renderAt(t);
  const L = S.auditList, E = S.auditEdges; S.auditList = null; S.auditEdges = null;
  const issues = [];
  for (const r of L) {
    const inScene = /^(label|tag) /.test(r.owner), lx = inScene && E ? E[0] : 0, rx = inScene && E ? E[1] : W;   // on the stage, the drapes are the edge
    const over = Math.max(lx - r.x0, r.x1 - rx, -r.y0, r.y1 - H);
    if (over > 6 && r.owner !== 'scene' && !r.box && !/ pass$/.test(r.owner)) issues.push({ kind: 'cut off', owner: r.owner, text: r.text, by: Math.round(over) });   // players running in from the edge are normal
  }
  const Z = S.spec.safeZone;   // thumbnails: the TikTok profile grid shows only a centred crop, so every piece of text must sit inside [x0, y0, x1, y1]
  if (Z) for (const r of L) {
    if (r.owner === 'scene' || r.owner === 'brand' || r.box) continue;   // the brand bug may sit outside: the profile is already theo6k's
    const out = Math.max(Z[0] - r.x0, r.x1 - Z[2], Z[1] - r.y0, r.y1 - Z[3]);
    if (out > 8) issues.push({ kind: 'outside safe zone', owner: r.owner, text: r.text, by: Math.round(out) });
  }
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j];
    if (a.owner === 'scene' || b.owner === 'scene') continue;
    if (a.owner === b.owner) {   // inside one card: text piling up on itself (e.g. timeline labels)
      if (a.text === b.text && Math.abs(a.x0 - b.x0) < 3 && Math.abs(a.y0 - b.y0) < 3) continue;   // the same word drawn twice on purpose (e.g. a white pass over a dark bar)
      if (a.box || b.box || a.rot || b.rot || !a.owner.startsWith('card ') || /stack|board|ballnumber|flytext|comments|shout/.test(a.owner)) continue;   // tilted text: its box is bigger than the word
      const jx = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), jy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
      const sm = Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
      if (jx > 2 && jy > 2 && jx * jy > 0.3 * sm) issues.push({ kind: 'overlap', owner: a.owner + ' (inside)', text: a.text + ' / ' + b.text });
      continue;
    }
    if (a.box || b.box) {   // a card's drawn area must keep 10 px clear of the headline/kicker text (it looked cramped at 7 px)
      const hl = a.box ? b : a, cb = a.box ? a : b;
      if (hl.owner !== 'headline' || hl.box) continue;
      const gx = Math.min(hl.x1, cb.x1 + 10) - Math.max(hl.x0, cb.x0 - 10), gy = Math.min(hl.y1, cb.y1 + 10) - Math.max(hl.y0, cb.y0 - 10);
      if (gx > 0 && gy > 0) issues.push({ kind: 'crowds', owner: cb.owner + ' / headline', text: hl.text });
      continue;
    }
    const ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (ix <= 2 || iy <= 2) continue;
    const small = Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0));
    if (ix * iy > 0.15 * small) issues.push({ kind: 'overlap', owner: a.owner + ' / ' + b.owner, text: a.text + ' / ' + b.text });
  }
  return issues;
};
let smallCv = null;
// everything a beat's picture depends on, as one string per beat: the processed beats back to the last cut (cameras and cards carry over), the beat after it, and the spec's own settings.
// build.py keeps rendered pieces under this key, so a fix in one scene re-renders only that scene. Call it before the first frame is drawn.
window.beatKeys = function () {
  const txt = S.beats.map(b => { const seen = new Set(); return JSON.stringify(b, function (k, v) { if (k === 'splitWorld' || (k === 'world' && b.sceneObj.type !== 'world3d') || k === 'vo') return undefined; if (v && typeof v === 'object') { if (seen.has(v) && !Array.isArray(v)) return '~' + (v.type || '') + (v.id || ''); seen.add(v); } return typeof v === 'function' ? String(v) : v; }); });
  const g = { ...S.spec }; for (const k of ['beats', 'music', 'title', 'voSpeed', 'hookPattern', 'newBuild', 'timings', 'newBuilds']) delete g[k]; const G = JSON.stringify(g) + S.dur;
  return S.beats.map((b, i) => { let k = Math.max(0, i - 1); const w3 = j => S.beats[j].sceneObj.type === 'world3d'; while (k > 0 && !S.beats[k].cut && !(w3(i) && w3(k))) k--;   // a 3D scene has its own camera, so only its neighbours matter
    return G + txt.slice(k, i + 2).join('|'); });
};
window.frame = function (t, type = 'jpeg', scale = 1) {
  renderAt(t);
  let src = cv;
  if (scale !== 1) {   // draft renders: encode a smaller frame (much less to encode and pipe to ffmpeg)
    const w = Math.round(W * scale / 2) * 2, h = Math.round(H * scale / 2) * 2;
    if (!smallCv || smallCv.width !== w) { smallCv = document.createElement('canvas'); smallCv.width = w; smallCv.height = h; }
    const sx = smallCv.getContext('2d'); sx.imageSmoothingQuality = 'medium'; sx.drawImage(cv, 0, 0, w, h); src = smallCv;
  }
  return type === 'png' ? src.toDataURL('image/png').split(',')[1] : src.toDataURL('image/jpeg', scale !== 1 ? 0.85 : 0.93).split(',')[1];
};
