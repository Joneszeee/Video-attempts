// Real 3D scenes (three.js, rendered by the software GPU): scene {"type": "world3d"} + beat "world": {...}. Keys and examples: TOOLBOX.md, "world3d".
// The eight techniques of the reel the user sent on 30 Dec 2026, all real: procedural terrain (noise height field, "form" grows it from boxes),
// GPU instancing (fans, trees, steps, the 10,000-runner swarm), HDR lighting (half-float buffer, one low sun, bloom, filmic tone map),
// shadow mapping, particle systems (dust, clouds, snow, sparks), motion blur (per-pixel velocity from depth, plus the players' own motion),
// destruction physics (rigid bodies, baked once so any frame can be drawn on its own) and character animation (jointed players, run cycle, poses, faces).
// Everything is a pure function of time: frames render in any order (stills, drafts and parallel chunks all match).
const W3 = { ready: false };
(function () {
  let T, X, R3, scene, cam, prevCam, sun, hemi, fill, rt, velRT, blurRT, toneRT, bloomRTs, quad, qScene, qCam, mats = {}, noiseTex, puffTex, cur = null, sets = {}, IW = 1080, IH = 1920;
  const STEP = 2.1, TOP = 50;
  const mul = seed => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const k = cl((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const eio = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  // ---------- noise ----------
  const hash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = x - xi, v = y - yi, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash(xi, yi), hash(xi + 1, yi), a), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), a), b); };
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { s += a * vn(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; } return s / n; };
  const ridged = (x, y, o = 4) => { let s = 0, a = 0.5, n = 0; for (let i = 0; i < o; i++) { const v = 1 - Math.abs(2 * vn(x, y) - 1); s += a * v * v; n += a; x = x * 2.1 + 5.3; y = y * 2.1 + 31.7; a *= 0.5; } return s / n; };
  // ---------- the trail: one step per goal, z = -STEP * goals ----------
  const pathX = s => 6.5 * Math.sin(s * 0.2) * sm(0, 6, s) * (1 - sm(43, 50, s)) + 0.0;
  const pathY = s => { const q = cl(s, 0, TOP + 1.2); return 0.7 * q + 0.006 * q * q; };
  const pathP = s => [pathX(s), pathY(s), -STEP * s];
  function height(x, z) {
    const s = -z / STEP, py = pathY(s), d = Math.abs(x - pathX(cl(s, 0, TOP + 4))), top = sm(TOP - 1, TOP + 2, s), flat = 3.1 + top * 7;
    const over = Math.max(0, d - flat), n = ridged(x * 0.045 + 3, z * 0.045 + 7, 5), n2 = fbm(x * 0.21, z * 0.21, 3);
    let r = py - 0.12 - 0.55 * Math.min(over, 9) - 1.25 * Math.max(0, over - 9) + Math.min(1, over / 5) * ((n - 0.45) * 13 * sm(2, 24, over) + (n2 - 0.5) * 2.6);
    if (s > TOP + 7) r -= Math.pow(s - TOP - 7, 1.35) * 1.4;   // the far side of the summit
    const base = -2.5 + 7 * fbm(x * 0.02 + 40, z * 0.02, 3) * sm(8, 40, d) + (s < 0 ? 0 : -2);
    const farD = Math.hypot(x, (z + 60) * 0.8), far = sm(75, 190, farD) * (24 + 105 * ridged(x * 0.0085 + 11, z * 0.0085 + 2, 5)) * (1 - 0.45 * sm(20, 90, z));
    const b2 = base + far, k = mix(0.5, 3, sm(3, 14, d)), h = cl(0.5 + 0.5 * (r - b2) / k, 0, 1);
    let y = mix(b2, r, h) + k * h * (1 - h);
    if (s < 1.5) y = mix(y, -0.12, (1 - sm(5, 16, d)) * (1 - sm(-1, 1.5, s)) * sm(-22, -8, s));   // base camp
    return y;
  }
  const slopeAt = (x, z) => { const e = 0.6; return Math.hypot(height(x + e, z) - height(x - e, z), height(x, z + e) - height(x, z - e)) / (2 * e); };

  // ---------- small helpers ----------
  const col = c => new T.Color(c);
  function canvasTex(w, h, fn, srgb = true) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
  function merged(list) {   // [{g, c, m}] -> one geometry with vertex colours
    const gs = list.map(({ g, c, m }) => { g = g.index ? g.toNonIndexed() : g.clone(); if (m) g.applyMatrix4(m); const n = g.attributes.position.count, a = new Float32Array(n * 3), k = col(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(key)) g.deleteAttribute(key); return g; });
    return X.mergeGeometries(gs);
  }
  const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));

  // ---------- light moods ----------
  const MOODS = {
    gold: { sun: '#ffc27a', sunI: 5.2, dir: [0.42, 0.44, 0.8], sky: '#a8caf0', gnd: '#7d6448', hemi: 1.35, top: '#2f6fb8', mid: '#8fb8dc', hor: '#ffd39a', fog: '#e8c39a', fogD: 0.0042, disc: 26, exp: 1.0 },
    front: { sun: '#ffd9a0', sunI: 5.0, dir: [0.5, 0.42, 0.75], sky: '#a9ccf2', gnd: '#6b5a45', hemi: 1.25, top: '#2a69b4', mid: '#7fb0de', hor: '#ffe0b0', fog: '#d9cdb8', fogD: 0.0035, disc: 26, exp: 1.0 },
    storm: { sun: '#9db4ff', sunI: 2.6, dir: [-0.5, 0.5, 0.6], sky: '#6f86b8', gnd: '#262a38', hemi: 1.0, top: '#0c1330', mid: '#26345e', hor: '#7e7fa8', fog: '#3c476e', fogD: 0.0085, disc: 3, exp: 1.05 },
    dusk: { sun: '#ff9a5c', sunI: 3.6, dir: [-0.8, 0.2, 0.5], sky: '#7d86c8', gnd: '#3a2c3c', hemi: 0.95, top: '#1b2358', mid: '#6a5a9a', hor: '#ff9d6a', fog: '#a4748a', fogD: 0.0058, disc: 18, exp: 1.02 },
    night: { sun: '#e4ecff', sunI: 3.6, dir: [0.35, 0.8, 0.5], sky: '#a9bdf0', gnd: '#35503c', hemi: 1.9, top: '#05070f', mid: '#0a1022', hor: '#1a2748', fog: '#0c1428', fogD: 0.004, disc: 0, exp: 1.05 },
    nightred: { sun: '#ffb3a0', sunI: 3.0, dir: [0.35, 0.8, 0.5], sky: '#d08a8a', gnd: '#3c2a26', hemi: 1.45, top: '#0a0306', mid: '#1d070c', hor: '#5a1622', fog: '#240a10', fogD: 0.006, disc: 0, exp: 1.02 },
    nightgold: { sun: '#ffe6b8', sunI: 4.4, dir: [0.35, 0.8, 0.5], sky: '#e8cfa0', gnd: '#3c4a30', hemi: 1.9, top: '#0a0806', mid: '#1c1408', hor: '#4a3410', fog: '#1c1408', fogD: 0.004, disc: 0, exp: 1.08 },
    cold: { sun: '#dfe8ff', sunI: 2.2, dir: [0.3, 0.3, -0.8], sky: '#8da2c4', gnd: '#3c4250', hemi: 1.1, top: '#39465f', mid: '#6b7b96', hor: '#b7c0cf', fog: '#8f9bb0', fogD: 0.0095, disc: 4, exp: 0.95 },
  };
  let sky;
  function buildSky() {
    sky = new T.Mesh(new T.SphereGeometry(900, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: col('#000') }, mid: { value: col('#000') }, hor: { value: col('#000') }, sunC: { value: col('#fff') }, dir: { value: new T.Vector3(0, 1, 0) }, disc: { value: 10 }, uN: { value: noiseTex }, uT: { value: 0 }, stars: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec3 d; uniform vec3 top,mid,hor,sunC,dir; uniform float disc,uT,stars; uniform sampler2D uN;
        void main(){ vec3 n = normalize(d); float h = n.y; vec3 c = mix(hor, mid, smoothstep(-.02,.22,h)); c = mix(c, top, smoothstep(.18,.75,h));
          float s = max(0., dot(n, dir)); c += sunC * (pow(s, 900.) * disc + pow(s, 60.) * disc * .035 + pow(s, 8.) * disc * .008);
          vec2 p = n.xz / max(.06, h + .12); float a = texture2D(uN, p*.05 + uT*.0016).r*.6 + texture2D(uN, p*.13 - uT*.002).r*.4; float cl = smoothstep(.52,.78,a) * smoothstep(.02,.2,h);
          c = mix(c, mix(hor, vec3(1.), .35) * (1. + pow(s, 6.)*1.6), cl*.6*(1.-stars*.7));
          vec2 gp = n.xz / max(.2,h) * 46., g = floor(gp), gf = fract(gp) - .5; float hs = fract(sin(dot(g, vec2(12.98,78.23))) * 43758.5); float st = step(.95, hs) * smoothstep(.11,.03,length(gf)) * smoothstep(.12,.45,h) * fract(hs*77.); c += st * stars * 1.6;
          gl_FragColor = vec4(c, 1.); }` }));
    sky.frustumCulled = false; sky.renderOrder = 3; scene.add(sky);
  }
  function setMood(m, m2, k, dir) {   // blend two moods
    const A = MOODS[m] || MOODS.gold, B = m2 ? MOODS[m2] : A; k = m2 ? k : 0;
    const c = key => col(A[key]).lerp(col(B[key]), k), n = key => mix(A[key], B[key], k), u = sky.material.uniforms;
    sun.color.copy(c('sun')); sun.intensity = n('sunI'); hemi.color.copy(c('sky')); hemi.groundColor.copy(c('gnd')); hemi.intensity = n('hemi');
    const d = new T.Vector3(...A.dir).normalize().lerp(new T.Vector3(...B.dir).normalize(), k).normalize(); if (dir) d.set(...dir).normalize(); W3.sunDir = d;
    u.top.value.copy(c('top')); u.mid.value.copy(c('mid')); u.hor.value.copy(c('hor')); u.sunC.value.copy(c('sun')); u.dir.value.copy(d); u.disc.value = n('disc'); u.stars.value = mix(/night|storm/.test(m) ? 1 : 0, /night|storm/.test(m2 || m) ? 1 : 0, k);
    scene.fog.color.copy(c('fog')); scene.fog.density = n('fogD'); mats.tone.uniforms.uExp.value = n('exp');
  }

  // ---------- terrain ----------
  function terrainMesh(x0, x1, z0, z1, nx, nz, sink) {
    const g = new T.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position, box = new Float32Array(p.count), c = new Float32Array(p.count * 3), wave = new Float32Array(p.count), K = new T.Color();
    const grass = col('#5f8a3a'), grass2 = col('#87a24a'), rock = col('#8b7f74'), rock2 = col('#5f5a5c'), snow = col('#f4f7fb'), dirt = col('#b08d62');
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i), x = mix(x0, x1, u), z = mix(z0, z1, v), hole = sink && x > sink[0] && x < sink[1] && z > sink[2] && z < sink[3];
      let y = height(x, z); const sl = slopeAt(x, z);
      const B = 7, bx = Math.floor(x / B) * B + B / 2, bz = Math.floor(z / B) * B + B / 2; box[i] = Math.round(height(bx, bz) / 3.5) * 3.5 - (hole ? 9 : 0);
      if (hole) y -= 9;
      p.setXYZ(i, x, y, z);
      const n = fbm(x * 0.12 + 5, z * 0.12, 3), d = Math.abs(x - pathX(cl(-z / STEP, 0, TOP + 4))), s = -z / STEP;
      K.copy(grass).lerp(grass2, cl(n * 1.6 - 0.3)); K.lerp(n > 0.5 ? rock : rock2, sm(0.62, 1.05, sl + (n - 0.5) * 0.5)); K.lerp(rock, sm(20, 34, y + n * 10) * 0.75);
      K.lerp(snow, sm(33, 44, y + (n - 0.5) * 16) * (1 - sm(1.1, 1.9, sl) * 0.8)); if (s > -4 && s < TOP + 1) K.lerp(dirt, (1 - sm(1.7, 3.3, d + (n - 0.5) * 1.8)) * (1 - 0.6 * sm(34, 46, y)));
      c.set([K.r, K.g, K.b], i * 3); wave[i] = cl((s + 14) / 80 + Math.abs(x) * 0.0016 + hash(Math.floor(x / 7), Math.floor(z / 7)) * 0.1);
    }
    g.setAttribute('aBox', new T.BufferAttribute(box, 1)); g.setAttribute('aWave', new T.BufferAttribute(wave, 1)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius += 40;
    const uni = { uForm: { value: 1 }, uN: { value: noiseTex } };
    const morph = sh => { sh.uniforms.uForm = uni.uForm; sh.uniforms.uN = uni.uN;
      sh.vertexShader = 'attribute float aBox, aWave; uniform float uForm; varying vec3 vW; varying float vF;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        'float fk = smoothstep(0., 1., clamp((uForm * 1.35 - aWave) / .3, 0., 1.)); float up = smoothstep(0., 1., clamp((uForm * 1.35 + .34 - aWave) / .22, 0., 1.)); vec3 transformed = vec3(position.x, mix(mix(-14., aBox, up), position.y, fk), position.z); vW = transformed; vF = fk;'); };
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, flatShading: true });
    mat.onBeforeCompile = sh => { morph(sh);
      sh.fragmentShader = 'varying vec3 vW; varying float vF; uniform sampler2D uN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float n1 = texture2D(uN, vW.xz * .043).r, n2 = texture2D(uN, vec2(vW.x + vW.z, vW.y * 2.2) * .06).r, n3 = texture2D(uN, vW.xz * .31).r;
        diffuseColor.rgb *= mix(1., .62 + .5 * n1 + .22 * n2 + .24 * n3, vF); diffuseColor.rgb = mix(mix(vec3(.93,.62,.18), vec3(.2,.5,.85), step(.5, fract(floor(vW.x/7.)*.5 + floor(vW.z/7.)*.5))) * .9, diffuseColor.rgb, vF);`); };
    const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = morph;
    const m = new T.Mesh(g, mat); m.customDepthMaterial = dm; m.castShadow = m.receiveShadow = true; m.userData.uni = uni; return m;
  }

  // ---------- instanced things ----------
  function fanGeo() { return merged([
    { g: new T.CapsuleGeometry(0.2, 0.42, 1, 7), c: '#ffffff', m: M4(0, 0.98, 0) }, { g: new T.SphereGeometry(0.15, 7, 5), c: '#d9a37c', m: M4(0, 1.55, 0) }, { g: new T.SphereGeometry(0.158, 7, 3, 0, 7, 0, 1.5), c: '#2a1d16', m: M4(0, 1.58, 0) },
    { g: new T.BoxGeometry(0.14, 0.66, 0.16), c: '#27304a', m: M4(-0.1, 0.35, 0) }, { g: new T.BoxGeometry(0.14, 0.66, 0.16), c: '#27304a', m: M4(0.1, 0.35, 0) },
    { g: new T.CapsuleGeometry(0.06, 0.42, 1, 4), c: '#ffffff', m: M4(-0.27, 1.45, 0, 0, 0, 0.35) }, { g: new T.CapsuleGeometry(0.06, 0.42, 1, 4), c: '#ffffff', m: M4(0.27, 1.45, 0, 0, 0, -0.35) }]); }
  function instanced(geo, n, mat, place, shadow = true) {
    const m = new T.InstancedMesh(geo, mat, n), O = new T.Object3D(), K = new T.Color(); let k = 0;
    for (let i = 0; i < n; i++) { O.position.set(0, 0, 0); O.rotation.set(0, 0, 0); O.scale.set(1, 1, 1); const c = place(i, O, K); if (c === false) continue; O.updateMatrix(); m.setMatrixAt(k, O.matrix); m.setColorAt(k, K); k++; }
    m.count = k; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; return m;
  }
  // per-frame culling: keep only the instances the camera or the shadow area can see (positions and colours come from a home copy)
  const VPm = { e: null, sx: null, sy: null, c: null, half: 0 };
  function cullSetup(vp, right, up, centre, half) { Object.assign(VPm, { e: vp.elements, sx: right, sy: up, c: centre, half }); }
  function seen(x, y, z, r, shadow) { const e = VPm.e, w = e[3] * x + e[7] * y + e[11] * z + e[15]; if (w > -r) { const m = w + r * 2.6; if (Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) < m + r * 2 && Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) < m) return true; }
    if (!shadow) return false; const dx = x - VPm.c.x, dy = y - VPm.c.y, dz = z - VPm.c.z, h = VPm.half + r; return Math.abs(dx * VPm.sx.x + dy * VPm.sx.y + dz * VPm.sx.z) < h && Math.abs(dx * VPm.sy.x + dy * VPm.sy.y + dz * VPm.sy.z) < h; }
  function cull(m, r, far) { const U = m.userData; if (!U.hm) { U.hm = m.instanceMatrix.array.slice(0, m.count * 16); U.hc = m.instanceColor.array.slice(0, m.count * 3); U.n = m.count; }
    const A = m.instanceMatrix.array, C = m.instanceColor.array, cx = cam.position.x, cz = cam.position.z, F2 = far ? far * far : 1e12; let k = 0; for (let i = 0; i < U.n; i++) { const o = i * 16, x = U.hm[o + 12], y = U.hm[o + 13], z = U.hm[o + 14], sc = Math.abs(U.hm[o + 5]) || 1; if ((x - cx) * (x - cx) + (z - cz) * (z - cz) > F2 || !seen(x, y + r * 0.5 * sc, z, r * Math.max(1, sc), m.castShadow)) continue; for (let j = 0; j < 16; j++) A[k * 16 + j] = U.hm[o + j]; C[k * 3] = U.hc[i * 3]; C[k * 3 + 1] = U.hc[i * 3 + 1]; C[k * 3 + 2] = U.hc[i * 3 + 2]; k++; }
    m.count = k; m.instanceMatrix.clearUpdateRanges(); m.instanceColor.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, k * 16); m.instanceColor.addUpdateRange(0, k * 3); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
  // a material whose instances jump on their own beat (fans), wave in the wind (trees) and grow in with the terrain ("form")
  function swayMat(kind, uni, o) {
    const m = new T.MeshStandardMaterial(o || { vertexColors: true, roughness: 0.85 });
    const f = sh => { sh.uniforms.uT = uni.uT; sh.uniforms.uJump = uni.uJump; sh.uniforms.uGrow = uni.uGrow;
      sh.vertexShader = 'uniform float uT, uJump, uGrow;\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
        vec3 ip = instanceMatrix[3].xyz; vec3 hp = fract(ip.xzx * .1031 + .5); hp += dot(hp, hp.yzx + 33.33); float ph = fract((hp.x + hp.y) * hp.z) * 6.283; float gk = smoothstep(0., 1., clamp((uGrow * 1.5 - clamp((-ip.z / 2.1 + 14.) / 80., 0., 1.)) / .16 - .6, 0., 1.)); transformed *= gk;` +
        (kind === 'fan' ? 'float jp = max(0., sin(uT * (6.5 + fract(ph) * 2.5) + ph)); transformed.y += jp * uJump * .42; transformed.x += sin(uT * 3. + ph) * .05 * transformed.y;'
          : kind === 'tree' ? 'transformed.x += sin(uT * 1.4 + ph + transformed.y * .6) * .035 * transformed.y;' : '')); };
    m.onBeforeCompile = f; const d = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); d.onBeforeCompile = f; m.customProgramCacheKey = d.customProgramCacheKey = () => 'sway-' + kind; m.userData.depth = d; return m;   // its own key: three.js would otherwise share one shader between fans, trees and rocks
  }

  // ---------- players: a jointed figure (bones as Object3Ds), forward = +z ----------
  function lathe(prof, seg = 14, sz = 1) { const g = new T.LatheGeometry(prof.map(p => new T.Vector2(p[0], p[1])), seg); if (sz !== 1) g.scale(1, 1, sz); g.computeVertexNormals(); return g; }
  function shirtTex(k, name, num) {
    return canvasTex(2048, 1024, (c, w, h) => {
      c.fillStyle = k.shirt; c.fillRect(0, 0, w, h);
      if (k.stripes) { const n = 14; for (let i = 0; i < n; i++) { c.fillStyle = k.stripes[i % 2]; c.fillRect(i * w / n, 0, w / n + 1, h); } }
      c.fillStyle = k.trim || k.text; c.globalAlpha = 0.9; c.fillRect(0, h - 26, w, 26); c.globalAlpha = 1;
      if (k.suit) { for (const x of [0, w]) { const P = (f, ...q) => { c.fillStyle = f; c.beginPath(); q.forEach((a, i) => c[i ? 'lineTo' : 'moveTo'](x + a[0], a[1])); c.fill(); }; P('#0e1118', [-215, 0], [215, 0], [26, 640], [-26, 640]); P('#f4f5f8', [-150, 0], [150, 0], [0, 560]); P(k.tie || '#d6283b', [-34, 40], [34, 40], [22, 110], [44, 430], [0, 500], [-44, 430], [-22, 110]); c.fillStyle = '#0a0c12'; c.fillRect(x - 3, 620, 6, h - 620); for (const y of [690, 800]) { c.beginPath(); c.arc(x + 22, y, 13, 0, 7); c.fill(); } } return; }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = k.text; c.strokeStyle = 'rgba(0,0,30,.55)'; c.lineJoin = 'round';
      c.font = '900 390px Inter'; c.lineWidth = 18; c.strokeText(num, w / 2, h * 0.56); c.fillText(num, w / 2, h * 0.56);
      let fs = 124; c.font = `900 ${fs}px Inter`; while (c.measureText(name).width > 560 && fs > 40) { fs -= 4; c.font = `900 ${fs}px Inter`; } c.lineWidth = 12; const ny = num === '' ? 0.4 : 0.24; c.strokeText(name, w / 2, h * ny); c.fillText(name, w / 2, h * ny);
      c.font = '900 120px Inter'; c.fillText(num, w * 0.045, h * 0.42);
    });
  }
  function makePlayer(o) {
    const skin = o.skin, k = o.kit, ghost = !!o.ghost, root = new T.Group(), J = {}, meshes = [];
    const std = (c, rough = 0.75, map) => { if (!ghost) return new T.MeshStandardMaterial({ color: map ? '#fff' : c, roughness: rough, map: map || null });
      const m = new T.MeshStandardMaterial({ color: map ? '#cfe4ff' : col(c).lerp(col('#9fd0ff'), 0.55), map: map || null, roughness: 0.4, transparent: true, opacity: 1 });
      m.onBeforeCompile = sh => { sh.uniforms.uFade = root.userData.fade; sh.fragmentShader = 'uniform float uFade;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `float rim = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 1.7);
        outgoingLight = outgoingLight * .42 + vec3(.03,.13,.33) + vec3(.35,.8,2.1) * rim * 1.6; diffuseColor.a = (.7 + .3 * rim) * uFade;\n#include <opaque_fragment>`); }; return m; };
    root.userData.fade = { value: 1 };
    const mSkin = std(skin, 0.62), mShirt = std(k.shirt, 0.8, shirtTex(k, o.name.toUpperCase(), String(o.num))), mSleeve = std(k.sleeve || (k.stripes ? k.stripes[0] : k.shirt), 0.8), mShorts = std(k.shorts, 0.8), mSocks = std(k.socks, 0.85), mBoot = std(o.boots || '#f2f2f2', 0.35), mHair = std(o.hair, 0.9), mWhite = std('#ffffff', 0.3), mDark = std('#1a1210', 0.4), mTrim = std(k.trim || k.text, 0.8), mBeard = std(o.beard || '#000', 0.9);
    const bone = (name, parent, x, y, z) => { const b = new T.Group(); b.position.set(x, y, z); parent.add(b); J[name] = b; return b; };
    const add = (b, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const q = new T.Mesh(g, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); q.scale.set(sx, sy, sz); q.castShadow = true; q.receiveShadow = !ghost; q.layers.enable(1); b.add(q); meshes.push(q);
      if (ghost) { const pre = new T.Mesh(g, mats.prepass); pre.position.copy(q.position); pre.rotation.copy(q.rotation); pre.scale.copy(q.scale); pre.renderOrder = 4; q.renderOrder = 5; b.add(pre); } return q; };
    const limb = (r, L) => lathe(r.map((v, i) => [v, -L * i / (r.length - 1)]).reverse(), 12);
    const hips = bone('hips', root, 0, 0.93, 0), spine = bone('spine', hips, 0, 0.08, 0), chest = bone('chest', spine, 0, 0.2, 0), neck = bone('neck', chest, 0, 0.32, 0.01), head = bone('head', neck, 0, 0.09, 0.01);
    add(hips, lathe([[0.001, -0.13], [0.13, -0.12], [0.178, -0.03], [0.172, 0.06], [0.155, 0.12], [0.001, 0.12]], 18, 0.78), mShorts);
    // one shirt mesh: waist, chest, shoulders (its texture carries the stripes, name and number on the back)
    add(spine, lathe([[0.163, -0.06], [0.16, 0.02], [0.172, 0.14], [0.19, 0.27], [0.2, 0.36], [0.193, 0.44], [0.16, 0.49], [0.085, 0.525], [0.062, 0.535]], 30, 0.68), mShirt);
    add(spine, new T.TorusGeometry(0.066, 0.013, 6, 18), mTrim, 0, 0.535, 0, Math.PI / 2);
    add(neck, new T.CylinderGeometry(0.052, 0.06, 0.13, 12), mSkin, 0, 0.03, 0);
    // head: skull, jaw, ears, nose, eyes, brows, mouth
    add(head, new T.SphereGeometry(0.122, 24, 18), mSkin, 0, 0.09, 0.0, 0, 0, 0, 0.9, 1.12, 1.0); add(head, new T.SphereGeometry(0.093, 18, 12), mSkin, 0, 0.022, 0.026, 0, 0, 0, 0.88, 0.86, 0.9);
    for (const s of [-1, 1]) { add(head, new T.SphereGeometry(0.03, 8, 8), mSkin, s * 0.11, 0.075, -0.005, 0, 0, 0, 0.45, 1, 0.8);
      const e = bone(s < 0 ? 'eyeR' : 'eyeL', head, s * 0.043, 0.098, 0.106); add(e, new T.SphereGeometry(0.0235, 12, 10), mWhite, 0, 0, 0, 0, 0, 0, 1.12, 0.82, 0.5); const pu = bone(s < 0 ? 'pupR' : 'pupL', e, 0, 0, 0.0105); add(pu, new T.SphereGeometry(0.0115, 10, 8), mDark, 0, 0, 0, 0, 0, 0, 1, 1, 0.45);
      const br = bone(s < 0 ? 'browR' : 'browL', head, s * 0.045, 0.133, 0.113); add(br, new T.CapsuleGeometry(0.0068, 0.036, 3, 6), mHair, 0, 0, 0, 0, 0, Math.PI / 2 + s * 0.12); }
    add(head, new T.SphereGeometry(0.018, 8, 8), mSkin, 0, 0.065, 0.127, 0, 0, 0, 0.9, 1.3, 1.1);
    const mo = bone('mouth', head, 0, 0.018, 0.105); add(mo, new T.SphereGeometry(0.02, 10, 8), std('#7a2f2c', 0.6), 0, 0, 0, 0, 0, 0, 1.4, 0.42, 0.4);
    if (o.beard) { add(head, new T.SphereGeometry(0.0955, 18, 10, 0, 7, 1.75, 1.4), mBeard, 0, 0.026, 0.026, -0.12, 0, 0, 0.89, 0.87, 0.91); add(head, new T.CapsuleGeometry(0.007, 0.05, 3, 6), mBeard, 0, 0.04, 0.117, 0, 0, Math.PI / 2); }
    const Rn = mul(o.num * 31);
    if (o.hairStyle === 'curly') { add(head, new T.SphereGeometry(0.124, 20, 12, 0, 7, 0, 1.45), mHair, 0, 0.1, -0.012, -0.28, 0, 0, 0.95, 1.12, 1.03); for (let i = 0; i < 74; i++) { const a = Rn() * 6.283, p = Math.pow(Rn(), 0.7) * 1.42, q = new T.Vector3(Math.sin(p) * Math.sin(a) * 0.117, 0.112 + Math.cos(p) * 0.14, Math.sin(p) * Math.cos(a) * 0.125 - 0.022); if (q.z > 0.075 && q.y < 0.175) continue; add(head, new T.IcosahedronGeometry(0.02 + Rn() * 0.012, 1), mHair, q.x, q.y, q.z); } }
    else if (o.hairStyle === 'crop') { add(head, new T.SphereGeometry(0.1255, 24, 14, 0, 7, 0, 1.5), mHair, 0, 0.092, -0.008, -0.2, 0, 0, 0.93, 1.13, 1.02); add(head, new T.SphereGeometry(0.098, 14, 10), mHair, 0, 0.06, -0.034, 0, 0, 0, 1.06, 1.15, 0.86); }
    else { if (o.hairStyle === 'bun') { add(head, new T.SphereGeometry(0.046, 14, 10), mHair, 0, 0.17, -0.128); add(head, new T.TorusGeometry(0.028, 0.009, 6, 14), mDark, 0, 0.155, -0.1, 0.9); } add(head, new T.SphereGeometry(0.128, 22, 14, 0, 7, 0, 1.62), mHair, 0, 0.098, -0.014, -0.3, 0, 0, 0.95, 1.13, 1.04); add(head, new T.SphereGeometry(0.1, 14, 10), mHair, 0, 0.05, -0.048, 0, 0, 0, 1.08, 1.25, 0.85); for (let i = 0; i < 13; i++) { const u = i / 12, an = mix(-1.15, 1.1, u), L = 0.03 + 0.035 * Math.sin(u * 2.4 + 0.5) + Rn() * 0.012; add(head, new T.CapsuleGeometry(0.0155, L, 3, 7), mHair, Math.sin(an) * 0.101, 0.176 - L * 0.32 - Math.abs(an) * 0.012, Math.cos(an) * 0.105 - 0.006, -0.42 * Math.cos(an), 0, 0.55 - 0.5 * Math.sin(an)); } for (const s of [-1, 1]) add(head, new T.CapsuleGeometry(0.022, 0.085, 3, 7), mHair, s * 0.106, 0.075, -0.022, 0.15, 0, s * 0.06); }
    for (const s of [-1, 1]) {   // s = +1: the player's left (his +x when he faces +z)
      const n = s > 0 ? 'L' : 'R', sh = bone('sh' + n, chest, s * 0.188, 0.195, 0), el = bone('el' + n, sh, 0, -0.27, 0), ha = bone('ha' + n, el, 0, -0.245, 0);
      add(sh, new T.SphereGeometry(0.069, 14, 12), mSleeve, 0, 0, 0); add(sh, limb([0.07, 0.074, 0.071, 0.07], 0.175), mSleeve); add(sh, limb(k.suit ? [0.07, 0.068, 0.063, 0.058] : [0.05, 0.049, 0.045, 0.041], 0.27), k.suit ? mSleeve : mSkin); add(sh, new T.TorusGeometry(0.066, 0.008, 5, 14), mTrim, 0, -0.17, 0, Math.PI / 2);
      add(el, new T.SphereGeometry(k.suit ? 0.058 : 0.041, 10, 8), k.suit ? mSleeve : mSkin); add(el, limb(k.suit ? [0.058, 0.056, 0.051, 0.046] : [0.041, 0.045, 0.036, 0.027], k.suit ? 0.225 : 0.245), k.suit ? mSleeve : mSkin); add(ha, new T.SphereGeometry(0.036, 10, 8), mSkin, 0, -0.035, 0, 0, 0, 0, 0.7, 1.3, 0.95); add(ha, new T.CapsuleGeometry(0.012, 0.035, 3, 6), mSkin, 0, -0.03, 0.03, 0.5);
      const th = bone('th' + n, hips, s * 0.088, -0.05, 0), kn = bone('kn' + n, th, 0, -0.42, 0), an = bone('an' + n, kn, 0, -0.4, 0);
      add(th, new T.SphereGeometry(0.096, 14, 10), mShorts, 0, -0.01, 0); add(th, limb([0.1, 0.108, 0.111, 0.113], 0.255), mShorts); add(th, limb(k.suit ? [0.108, 0.105, 0.094, 0.082] : [0.088, 0.085, 0.07, 0.055], 0.42), k.suit ? mShorts : mSkin); add(kn, new T.SphereGeometry(k.suit ? 0.082 : 0.056, 12, 10), k.suit ? mShorts : mSkin); add(kn, limb(k.suit ? [0.082, 0.08, 0.076, 0.074] : [0.055, 0.058, 0.05, 0.036], 0.4), k.suit ? mShorts : mSkin); add(kn, limb([0.058, 0.066, 0.063, 0.051, 0.041], 0.4), k.suit ? mShorts : mSocks, 0, -0.045, 0, 0, 0, 0, 1, 0.9, 1); add(kn, new T.TorusGeometry(0.0585, 0.011, 5, 14), mTrim, 0, -0.055, 0, Math.PI / 2);
      add(an, new T.SphereGeometry(0.047, 12, 8), mBoot, 0, -0.02, -0.005); add(an, new T.CapsuleGeometry(0.043, 0.135, 4, 10), mBoot, 0, -0.043, 0.065, Math.PI / 2, 0, 0, 1, 1, 0.8);
    }
    const one = std('#ffffff', 0.68); one.color.set('#ffffff'); one.vertexColors = true; for (const b of Object.values(J)) { const parts = b.children.filter(c => c.isMesh && c.material !== mShirt && c.material !== mats.prepass); if (!parts.length) continue;
      const g = merged(parts.map(c => { c.updateMatrix(); return { g: c.geometry, c: '#' + c.material.color.getHexString(), m: c.matrix }; })); for (const c of parts) { b.remove(c); meshes.splice(meshes.indexOf(c), 1); } if (ghost) for (const c of b.children.filter(c => c.material === mats.prepass && c.geometry !== b.children.find(x => x.material === mShirt)?.geometry)) b.remove(c); add(b, g, one); }
    root.userData.J = J; root.userData.meshes = meshes; root.userData.o = o; for (const m of meshes) m.userData.prev = new T.Matrix4(); root.traverse(q => { q.frustumCulled = false; });
    return root;
  }
  // poses: joint angles in degrees. sh/th: + = forward (flexion), shz: + = arm away from the body; el, kn: + = bent.
  const REST = { hx: 0, hy: 0, bob: 0, sp: 4, spy: 0, spz: 0, nk: 0, nky: 0, shL: 6, shR: 6, szL: 9, szR: 9, elL: 18, elR: 18, twL: 0, twR: 0, thL: 0, thR: 0, tzL: 3, tzR: 3, knL: 4, knR: 4, anL: 0, anR: 0, brow: 0, eye: 1, mouth: 0.3, gaze: 0 };
  const POSES = {
    idle: {}, kickBack: { sp: 6, spy: 28, shL: -30, shR: 40, szL: 35, szR: 62, elL: 35, elR: 25, thL: -42, thR: 12, knL: 98, knR: 22, anL: -25, hy: 14 },
    kickHit: { sp: 2, spy: -14, shL: 30, shR: -28, szL: 30, szR: 60, elL: 30, elR: 25, thL: 32, thR: -4, knL: 24, knR: 14, anL: -32, hy: -10 },
    kickThru: { sp: -10, spy: -34, shL: 52, shR: -46, szL: 26, szR: 66, elL: 35, elR: 30, thL: 92, thR: -10, knL: 16, knR: 10, anL: -30, hy: -26, bob: 0.03 },
    lookUp: { sp: -4, nk: -26, shL: 4, shR: 4, szL: 14, szR: 14, elL: 14, elR: 14, brow: 6 }, hips: { sp: 0, shL: -14, shR: -14, szL: 50, szR: 50, twL: 74, twR: 74, elL: 104, elR: 104, tzL: 8, tzR: 8 },
    arms: { sp: -8, shL: 20, shR: 20, szL: 140, szR: 140, elL: 14, elR: 14, tzL: 12, tzR: 12, nk: -14, mouth: 1.7, brow: 8 }, slump: { sp: 24, nk: 30, shL: 16, shR: 16, szL: 4, szR: 4, elL: 8, elR: 8, knL: 10, knR: 10, thL: 8, thR: 8, brow: 14, mouth: 0.4 },
  };
  function runPose(ph, k = 1, steep = 0.35) {   // k: effort (jog 0.7, sprint 1.25)
    const c = Math.cos, w = (p, a, b) => { let d = ((p - a) % 6.2832 + 9.4248) % 6.2832 - 3.1416; return Math.exp(-(d * d) / (b * b)); };
    const leg = p => ({ th: 20 + 12 * steep + 46 * k * c(p), kn: 14 + 14 * w(p, 0.8, 0.8) + 100 * k * w(p, 4.35, 0.95), an: -12 * w(p, 0, 0.8) + 34 * w(p, 3.0, 0.7) }), L = leg(ph), R = leg(ph + Math.PI);
    return { hx: 0, hy: 9 * k * c(ph), bob: 0.05 * k * Math.abs(Math.sin(ph + 0.5)) - 0.03, sp: 11 + 12 * steep + 5 * k, spy: -16 * k * c(ph), spz: 2.5 * Math.sin(ph), nk: -13 - 9 * steep, nky: 6 * k * c(ph), shL: 4 - 50 * k * c(ph), shR: 4 + 50 * k * c(ph), szL: 13, szR: 13, elL: 82 - 16 * c(ph), elR: 82 + 16 * c(ph), thL: L.th, thR: R.th, tzL: 1, tzR: 1, knL: L.kn, knR: R.kn, anL: L.an, anR: R.an, brow: -4, eye: 1, mouth: 0.75, gaze: 0 };
  }
  const blendPose = (a, b, k) => { const o = {}; for (const q of Object.keys(REST)) o[q] = mix(a[q] ?? REST[q], b[q] ?? REST[q], k); return o; };
  function applyPose(pl, p) {
    const J = pl.userData.J, d = Math.PI / 180;
    J.hips.position.y = 0.93 + p.bob; J.hips.rotation.set(p.hx * d, p.hy * d, 0); J.spine.rotation.set(p.sp * d * 0.55, p.spy * d * 0.5, p.spz * d); J.chest.rotation.set(p.sp * d * 0.0, p.spy * d * 0.0, 0); J.neck.rotation.set((p.nk + 0) * d, p.nky * d, 0); J.head.rotation.set(p.nk * d * 0.3, p.nky * d * 0.35, 0);
    for (const [n, s] of [['L', 1], ['R', -1]]) { J['sh' + n].rotation.set(-(p['sh' + n]) * d, -s * (p['tw' + n] || 0) * d, s * p['sz' + n] * d, 'ZXY'); J['el' + n].rotation.set(-p['el' + n] * d, 0, 0); J['th' + n].rotation.set(-p['th' + n] * d, 0, s * p['tz' + n] * d); J['kn' + n].rotation.set(p['kn' + n] * d, 0, 0); J['an' + n].rotation.set(p['an' + n] * d, 0, 0); J['brow' + n].rotation.z = s * -p.brow * 1.6 * d; J['brow' + n].position.y = 0.133 + p.brow * 0.0009; J['eye' + n].scale.set(1, p.eye, 1); J['pup' + n].position.x = p.gaze * 0.009; }
    J.mouth.scale.set(1 + (p.mouth - 0.3) * 0.12, 0.6 + p.mouth * 1.35, 1);
  }

  // ---------- football ----------
  function ballMesh(r = 0.13) {
    const t = canvasTex(1024, 512, (c, w, h) => { c.fillStyle = '#f7f7f4'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1c22'; const N = 12, pts = [[0, 1], [0, -1]]; for (let i = 0; i < 5; i++) { pts.push([i / 5, 0.45], [(i + 0.5) / 5, -0.45]); }
      for (const [u, y] of pts) for (const du of [-1, 0, 1]) { const Y = h * (0.5 - Math.asin(cl(y, -0.999, 0.999)) / Math.PI), kx = 1 / Math.max(0.12, Math.sqrt(1 - Math.min(0.99, y * y))); c.beginPath(); for (let k = 0; k < 5; k++) { const a = -1.57 + k * 1.2566; c[k ? 'lineTo' : 'moveTo']((u + du) * w + Math.cos(a) * 58 * kx, Y + Math.sin(a) * 58); } c.fill(); } });
    const m = new T.Mesh(new T.SphereGeometry(r, 24, 18), new T.MeshStandardMaterial({ map: t, roughness: 0.45 })); m.castShadow = true; m.layers.enable(1); m.userData.prev = new T.Matrix4(); m.frustumCulled = false; return m;
  }

  // ---------- particles: soft puffs, each a pure function of time ----------
  function puffs(n, additive) {
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const P = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), C = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); P.setUsage(T.DynamicDrawUsage); C.setUsage(T.DynamicDrawUsage); g.setAttribute('aP', P); g.setAttribute('aC', C); g.instanceCount = 0;
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending, uniforms: { map: { value: puffTex }, tD: { value: null }, uSun: { value: col('#fff') }, uSoft: { value: 0 } },
      vertexShader: 'attribute vec4 aP, aC; varying vec4 c; varying vec2 u; varying float vz; void main(){ c = aC; float r = aP.w * 1.7; float a = fract(aP.x*3.7+aP.z*1.3)*6.28; vec2 p = mat2(cos(a),sin(a),-sin(a),cos(a)) * position.xy * aP.w; vec4 v = viewMatrix * vec4(aP.xyz, 1.); v.xy += p; vz = -v.z; u = uv; gl_Position = projectionMatrix * v; }',
      fragmentShader: 'uniform sampler2D map; varying vec4 c; varying vec2 u; varying float vz; void main(){ vec4 t = texture2D(map, u); float a = t.a * c.a * smoothstep(.3, 1.6, vz); if (a < .003) discard; gl_FragColor = vec4(c.rgb * (.55 + .45 * t.r), a); }' }));
    m.frustumCulled = false; m.renderOrder = additive ? 9 : 8; m.userData = { P, C, n, k: 0 };
    m.reset = () => { m.userData.k = 0; }; m.push = (x, y, z, s, r, gg, b, a) => { const u = m.userData; if (u.k >= u.n || a <= 0.004 || s <= 0) return; P.array.set([x, y, z, s], u.k * 4); C.array.set([r, gg, b, a], u.k * 4); u.k++; }; m.done = () => { g.instanceCount = m.userData.k; P.needsUpdate = C.needsUpdate = true; };
    return m;
  }
  let smoke, sparks;

  // ---------- post: motion blur, bloom, filmic output ----------
  const FS = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }';
  function buildPost() {
    qScene = new T.Scene(); qCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; qScene.add(quad);
    const mk = (u, f) => new T.ShaderMaterial({ uniforms: u, vertexShader: FS, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false });
    mats.vel = new T.ShaderMaterial({ uniforms: { uPrev: { value: new T.Matrix4() }, uPVP: { value: new T.Matrix4() }, uVP: { value: new T.Matrix4() } },
      vertexShader: 'uniform mat4 uPrev, uPVP, uVP; varying vec4 a, b; varying float z; void main(){ a = uVP * modelMatrix * vec4(position,1.); b = uPVP * uPrev * vec4(position,1.); vec4 v = viewMatrix * modelMatrix * vec4(position,1.); z = -v.z; gl_Position = projectionMatrix * v; }',
      fragmentShader: 'varying vec4 a, b; varying float z; void main(){ gl_FragColor = vec4((a.xy/a.w - b.xy/b.w) * .5, z, 1.); }' });
    mats.blur = mk({ tC: { value: null }, tD: { value: null }, tV: { value: null }, uInv: { value: new T.Matrix4() }, uPVP: { value: new T.Matrix4() }, uAmt: { value: 1 }, near: { value: 0.1 }, far: { value: 1000 } }, `varying vec2 u; uniform sampler2D tC, tD, tV; uniform mat4 uInv, uPVP; uniform float uAmt, near, far;
      float lin(float d){ return near * far / (far - d * (far - near)); } float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056,.00583715)))); }
      void main(){ float d = texture2D(tD, u).r; vec4 v = texture2D(tV, u); vec2 vel; float mine = 0.; if (v.a > .5 && v.z < lin(d) + .12) { vel = v.xy; mine = 1.; } else { vec4 w = uInv * vec4(vec3(u, d) * 2. - 1., 1.); w /= w.w; vec4 p = uPVP * w; vel = u - (p.xy / p.w * .5 + .5); if (d >= .99999) vel *= .6; }
        vel *= uAmt; float L = length(vel * vec2(1., 1.7778)); if (L > .075) vel *= .075 / L; vec3 c = texture2D(tC, u).rgb; if (L < .0012) { gl_FragColor = vec4(c, 1.); return; }
        float n = clamp(ceil(L * 420.), 3., 11.), j = ign(gl_FragCoord.xy) - .5, W = 1.; for (int i = 0; i < 11; i++) { if (float(i) >= n) break; float k = (float(i) + .5 + j) / n - .5; vec2 q = clamp(u + vel * k, 0., 1.); vec4 vv = texture2D(tV, q); float same = 1.; if (mine < .5 && vv.a > .5) same = .08; if (mine > .5 && vv.a < .5) same = .35; c += texture2D(tC, q).rgb * same; W += same; } gl_FragColor = vec4(c / W, 1.); }`);
    mats.bright = mk({ t: { value: null }, th: { value: 1.05 } }, 'varying vec2 u; uniform sampler2D t; uniform float th; void main(){ vec3 c = min(texture2D(t, u).rgb, vec3(24.)); float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(th, th * 1.8, l), 1.); }');
    mats.gauss = mk({ t: { value: null }, d: { value: new T.Vector2() } }, 'varying vec2 u; uniform sampler2D t; uniform vec2 d; void main(){ vec3 c = texture2D(t,u).rgb * .2270270270; c += (texture2D(t,u+d*1.3846153846).rgb + texture2D(t,u-d*1.3846153846).rgb) * .3162162162; c += (texture2D(t,u+d*3.2307692308).rgb + texture2D(t,u-d*3.2307692308).rgb) * .0702702703; gl_FragColor = vec4(c,1.); }');
    mats.sum = mk({ b0: { value: null }, b1: { value: null }, b2: { value: null } }, 'varying vec2 u; uniform sampler2D b0, b1, b2; void main(){ gl_FragColor = vec4(texture2D(b0,u).rgb*.42 + texture2D(b1,u).rgb*.34 + texture2D(b2,u).rgb*.3, 1.); }');   // the three bloom sizes added up once at quarter size
    mats.tone = mk({ t: { value: null }, b0: { value: null }, uExp: { value: 1 }, uBloom: { value: 1 }, uSat: { value: 1.08 } }, `varying vec2 u; uniform sampler2D t, b0; uniform float uExp, uBloom, uSat;
      vec3 aces(vec3 x){ const mat3 A = mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), B = mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x = A * x; x = (x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(B * x, 0., 1.); }
      void main(){ vec3 c = texture2D(t, u).rgb; c += texture2D(b0,u).rgb * uBloom * .62; c = aces(c * uExp * 1.05); float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, uSat); vec2 v = u - .5; c = pow(clamp(c,0.,1.), vec3(1./2.2)) * (1. - dot(v, v) * .42); gl_FragColor = vec4(c, dot(c, vec3(.299,.587,.114))); }`);
    mats.out = mk({ t: { value: null }, px: { value: new T.Vector2() } }, `varying vec2 u; uniform sampler2D t; uniform vec2 px;
      void main(){ vec4 M = texture2D(t, u); float lm = M.a, a = texture2D(t, u+vec2(-px.x,-px.y)).a, b = texture2D(t, u+vec2(px.x,-px.y)).a, c = texture2D(t, u+vec2(-px.x,px.y)).a, d = texture2D(t, u+px).a, mn = min(lm,min(min(a,b),min(c,d))), mx = max(lm,max(max(a,b),max(c,d))); vec3 m = M.rgb;
        if (mx - mn > .045) { vec2 dir = vec2(-((a+b)-(c+d)), (a+c)-(b+d)); float r = 1./(min(abs(dir.x),abs(dir.y)) + max((a+b+c+d)*.03125, .0078)); dir = clamp(dir*r, -8., 8.) * px; vec4 A = .5*(texture2D(t,u+dir*(-.1667)) + texture2D(t,u+dir*.1667)), B = A*.5 + .25*(texture2D(t,u-dir*.5)+texture2D(t,u+dir*.5)); m = (B.a < mn || B.a > mx) ? A.rgb : B.rgb; }
        gl_FragColor = vec4(m, 1.); }`);
  }
  const pass = (m, target) => { quad.material = m; R3.setRenderTarget(target); R3.render(qScene, qCam); };

  // three.js takes 17 samples of the shadow map for every pixel. Five (the centre and the corners) already agree everywhere except along an edge, so only edges get all 17: same picture, far less work.
  function fastShadows() {
    const C = T.ShaderChunk, k = 'shadowmap_pars_fragment', s = C[k]; if (s.includes('fastSum')) return; const i = s.indexOf('shadow = (', s.indexOf('SHADOWMAP_TYPE_PCF )')), j = s.indexOf(';', s.indexOf('( 1.0 / 17.0 )', i)) + 1; if (i < 0 || j < 1) throw new Error('fastShadows: three.js changed its shadow code');
    const q = (x, y) => `texture2DCompare( shadowMap, shadowCoord.xy + vec2( ${x}, ${y} ), shadowCoord.z )`;
    C[k] = s.slice(0, i) + `float fastSum = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) + ${q('dx0', 'dy0')} + ${q('dx1', 'dy0')} + ${q('dx0', 'dy1')} + ${q('dx1', 'dy1')};
			if ( fastSum < 0.5 ) shadow = 0.0; else if ( fastSum > 4.5 ) shadow = 1.0; else shadow = ( fastSum + ${[['0.0', 'dy0'], ['dx2', 'dy2'], ['0.0', 'dy2'], ['dx3', 'dy2'], ['dx0', '0.0'], ['dx2', '0.0'], ['dx3', '0.0'], ['dx1', '0.0'], ['dx2', 'dy3'], ['0.0', 'dy3'], ['dx3', 'dy3'], ['0.0', 'dy1']].map(a => q(...a)).join(' + ')} ) * ( 1.0 / 17.0 );` + s.slice(j);
  }

  // ---------- setup ----------
  function init(scale) {
    T = window.THREE; X = window.THREEX; fastShadows(); IW = Math.round(1080 * scale); IH = Math.round(1920 * scale);
    R3 = new T.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); R3.setPixelRatio(1); R3.setSize(IW, IH, false); R3.shadowMap.enabled = true; R3.shadowMap.type = T.PCFShadowMap; R3.toneMapping = T.NoToneMapping; R3.outputColorSpace = T.LinearSRGBColorSpace; R3.debug.checkShaderErrors = true;
    scene = new T.Scene(); scene.fog = new T.FogExp2('#fff', 0.004); cam = new T.PerspectiveCamera(48, IW / IH, 0.12, 1200); prevCam = cam.clone();
    sun = new T.DirectionalLight('#fff', 4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; hemi = new T.HemisphereLight('#fff', '#444', 1); fill = new T.DirectionalLight('#fff', 0.5); scene.add(sun, sun.target, hemi, fill, fill.target);   // fill: a soft light from the camera, no shadow, so faces read when the sun is behind them
    const nd = new Uint8Array(256 * 256 * 4); for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { let s = 0, a = 0.5, f = 8, n = 0; for (let o = 0; o < 5; o++) { const X0 = x / 256 * f, Y0 = y / 256 * f, xi = Math.floor(X0), yi = Math.floor(Y0), u = X0 - xi, v = Y0 - yi, uu = u * u * (3 - 2 * u), vv = v * v * (3 - 2 * v), h = (i, j) => hash((i % f + f) % f + o * 71, (j % f + f) % f + o * 13); s += a * mix(mix(h(xi, yi), h(xi + 1, yi), uu), mix(h(xi, yi + 1), h(xi + 1, yi + 1), uu), vv); n += a; a *= 0.55; f *= 2; } const q = s / n * 255; nd.set([q, q, q, 255], (y * 256 + x) * 4); }
    noiseTex = new T.DataTexture(nd, 256, 256); noiseTex.wrapS = noiseTex.wrapT = T.RepeatWrapping; noiseTex.minFilter = T.LinearMipmapLinearFilter; noiseTex.magFilter = T.LinearFilter; noiseTex.generateMipmaps = true; noiseTex.needsUpdate = true;
    puffTex = canvasTex(256, 256, (c, w) => { const im = c.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const X0 = (x / w - 0.5) * 2, Y0 = (y / w - 0.5) * 2, r = Math.hypot(X0, Y0), n = fbm(x * 0.03, y * 0.03, 5), a = cl((1 - r) * 1.5 - (1 - n) * 0.75 + 0.05), lit = cl(0.62 + 0.5 * (n - 0.5) - Y0 * 0.42); im.data.set([lit * 255, lit * 255, lit * 255, a * a * (3 - 2 * a) * 255], (y * w + x) * 4); } c.putImageData(im, 0, 0); }, false);
    mats.prepass = new T.MeshBasicMaterial({ colorWrite: false }); buildPost(); buildSky();
    const mkRT = (w, h, o = {}) => new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o });
    rt = mkRT(IW, IH, { depthTexture: new T.DepthTexture(IW, IH, T.UnsignedIntType) }); velRT = mkRT(IW >> 1, IH >> 1, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); blurRT = mkRT(IW, IH); toneRT = mkRT(IW, IH, { type: T.UnsignedByteType }); bloomRTs = [4, 8, 16].map(d => [mkRT(Math.round(IW / d), Math.round(IH / d)), mkRT(Math.round(IW / d), Math.round(IH / d))]); mats.out.uniforms.px.value.set(1 / IW, 1 / IH);
    smoke = puffs(2600, false); sparks = puffs(5000, true); scene.add(smoke, sparks);
  }

  Object.defineProperties(W3, Object.getOwnPropertyDescriptors({ mul, cl, mix, sm, eio, fbm, vn, hash, ridged, STEP, TOP, pathX, pathY, pathP, height, slopeAt, col, canvasTex, merged, M4, MOODS, setMood, terrainMesh, fanGeo, instanced, swayMat, makePlayer, POSES, REST, runPose, blendPose, applyPose, ballMesh, init, pass, mats,
    get T() { return T; }, get X() { return X; }, get R3() { return R3; }, get scene() { return scene; }, get cam() { return cam; }, get prevCam() { return prevCam; }, get sun() { return sun; }, get fill() { return fill; }, get hemi() { return hemi; }, get sky() { return sky; }, get smoke() { return smoke; }, get sparks() { return sparks; }, get rt() { return rt; }, get velRT() { return velRT; }, get blurRT() { return blurRT; }, get toneRT() { return toneRT; }, cull, cullSetup, seen, get bloomRTs() { return bloomRTs; }, get size() { return [IW, IH]; }, noise: () => noiseTex }));
})();
