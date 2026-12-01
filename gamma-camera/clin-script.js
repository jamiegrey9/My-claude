/* Clinical mode device script. DATA_CLIN is inlined by build.mjs. */
(() => {
const DATA = DATA_CLIN;
const { X, STEPS } = DATA;
const R0 = document.querySelector('[data-mode="clinical"]');
const $ = (s) => R0.querySelector(s), $$ = (s) => [...R0.querySelectorAll(s)];
const NS = "http://www.w3.org/2000/svg";
const cam = $(".cam");
const proj = (p) => [X.O[0] + p[0] * X.ex[0] + p[1] * X.ey[0] + p[2] * X.ez[0], X.O[1] + p[0] * X.ex[1] + p[1] * X.ey[1] + p[2] * X.ez[1]];
const mk = (tag, parent, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const [a, v] of Object.entries(attrs)) el.setAttribute(a, v); parent.appendChild(el); return el; };
const rnd = (a, b) => a + Math.random() * (b - a);
const gauss = () => { let u = 0; while (!u) u = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random()); };
const V = X.V, LT = X.LIGHT, BANDS = X.BANDS, HB = X.HB;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const P2 = (p) => { const q = proj(p); return q[0].toFixed(1) + " " + q[1].toFixed(1); };
const tech = { dist: 20, counts: 150000, views: 120 };
const SKIN = 62;               // anterior skin above the axis (mm)
const R_SPECT = 300, R_PARK = 470, R_LOW = 140;
const DEG = Math.PI / 180;

/* ---------- heads (drawn live so they can turn) ---------- */
const layers = { back: { heads: $('[data-layer="back"][data-part="heads"]'), col: $('[data-layer="back"][data-part="collimators"]') }, front: { heads: $('[data-layer="front"][data-part="heads"]'), col: $('[data-layer="front"][data-part="collimators"]') } };
function hull(pts){
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts){ while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--){ const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const tone = (n) => { const s = dot(unit(n), LT); let t = 0; while (t < BANDS.length && s >= BANDS[t]) t++; return t; };
function boxSvg(phi, r0, r1, t0, t1, a0, a1, cls){
  const c = Math.cos(phi), s = Math.sin(phi);
  const W = (r, t, a) => [a, r * c - t * s, r * s + t * c];
  const rh = [0, c, s], th = [0, -s, c], ah = [1, 0, 0];
  const F = [
    [[r0, t0, a0], [r0, t1, a0], [r0, t1, a1], [r0, t0, a1], rh.map((v) => -v)], [[r1, t0, a0], [r1, t1, a0], [r1, t1, a1], [r1, t0, a1], rh],
    [[r0, t0, a0], [r1, t0, a0], [r1, t0, a1], [r0, t0, a1], th.map((v) => -v)], [[r0, t1, a0], [r1, t1, a0], [r1, t1, a1], [r0, t1, a1], th],
    [[r0, t0, a0], [r1, t0, a0], [r1, t1, a0], [r0, t1, a0], ah.map((v) => -v)], [[r0, t0, a1], [r1, t0, a1], [r1, t1, a1], [r0, t1, a1], ah],
  ];
  let out = "", faceIn = null;
  for (const f of F){
    const n = f[4]; if (dot(n, V) <= 0) continue;
    out += '<path class="hd ' + cls + '" data-shade="' + tone(n) + '" d="M' + f.slice(0, 4).map((q) => P2(W(...q))).join("L") + 'Z"/>';
    if (f === F[0]) faceIn = f;
  }
  const corners = []; for (const r of [r0, r1]) for (const t of [t0, t1]) for (const a of [a0, a1]) corners.push(proj(W(r, t, a)));
  out += '<path class="iso-line iso-edge" data-tone="mid" d="M' + hull(corners).map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L") + 'Z"/>';
  if (faceIn && cls === "col"){ let h = ""; for (let t = t0 + 25; t < t1; t += 25) h += "M" + P2(W(r0, t, a0 + 8)) + "L" + P2(W(r0, t, a1 - 8)); out += '<path class="hd-hex" d="' + h + '"/>'; }
  return out;
}
function headSvg(phi, R){
  return {
    house: boxSvg(phi, R + HB.col, R + HB.depth, -HB.t, HB.t, -HB.a, HB.a, "") + boxSvg(phi, R + HB.depth - 115, R + HB.depth, -110, 110, HB.a, 300, "") ,
    col: boxSvg(phi, R, R + HB.col, -HB.colT, HB.colT, -HB.colA, HB.colA, "col"),
  };
}
const H = { phi: 90 * DEG, R1: R_PARK, R2: R_PARK };
let lastKey = "";
function drawHeads(){
  const key = H.phi.toFixed(4) + H.R1.toFixed(1) + H.R2.toFixed(1);
  if (key === lastKey) return; lastKey = key;
  const html = { back: { heads: "", col: "" }, front: { heads: "", col: "" } };
  for (const [phi, R] of [[H.phi, H.R1], [H.phi + Math.PI, H.R2]]){
    const side = V[1] * Math.cos(phi) + V[2] * Math.sin(phi) > 0 ? "front" : "back";
    const s = headSvg(phi, R); html[side].heads += s.house; html[side].col += s.col;
  }
  for (const side of ["back", "front"]){ layers[side].heads.innerHTML = html[side].heads; layers[side].col.innerHTML = html[side].col; }
}

/* ---------- tracer particles ---------- */
const gT = $(".fx-tracer"), gP = $(".fx-photons"), gH = $(".fx-hits");
const thyPoint = () => { if (Math.random() < .08) return [X.THY.isth.x + rnd(-4, 4), rnd(-12, 12), X.THY.isth.z]; const l = X.THY.lobes[Math.random() < .5 ? 0 : 1]; for (;;){ const p = [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]; if (p[0] * p[0] + p[1] * p[1] + p[2] * p[2] < 1) return [l.x + p[0] * l.ax, l.y + p[1] * l.ay, l.z + p[2] * l.az]; } };
const fate = (i) => i % 9 === 0 || i % 9 === 4 ? "thy" : i % 13 === 3 ? "sal" : i % 17 === 5 ? "sto" : i % 7 === 2 ? "bla" : "blood";
const parts = Array.from({ length: 110 }, (_, i) => ({ el: mk("circle", gT, { r: 3.2, class: "tr", opacity: 0 }), fate: fate(i), blood: X.BLOOD[i % X.BLOOD.length], pos: null, path: null, seg: 0, t0: i * .028 }));
function finalPos(p){
  if (p.fate === "thy") return p.thy ||= thyPoint();
  if (p.fate === "sal") { const g = X.SAL[Math.floor(Math.random() * 4)]; return p.sal ||= [g.x + rnd(-5, 5), g.y + rnd(-5, 5), g.z + rnd(-5, 5)]; }
  if (p.fate === "sto") return p.sto ||= [-520 + rnd(-30, 30), 70 + rnd(-25, 25), 30 + rnd(-15, 15)];
  if (p.fate === "bla") return p.bla ||= [-900 + rnd(-20, 20), rnd(-25, 25), -40 + rnd(-15, 15)];
  return p.blood;
}
let tracerClock = 0;
function tracer(dt, step, cur){
  const show = step <= 2 ? 1 : 0;
  for (const p of parts){
    let pos, op = 0;
    if (step === 0){
      const t = tracerClock - p.t0;
      if (t > 0){
        const path = [...X.VEIN, p.blood];
        const v = 520, seg = path.slice(1).map((q, i) => Math.hypot(...q.map((c, j) => c - path[i][j]))), tot = seg.reduce((a, b) => a + b, 0);
        let s = Math.min(tot, t * v), i = 0; while (i < seg.length - 1 && s > seg[i]){ s -= seg[i]; i++; }
        const f = seg[i] ? Math.min(1, s / seg[i]) : 1; pos = path[i].map((c, j) => c + (path[i + 1][j] - c) * f); op = .95;
      }
    } else {
      const u = step === 1 ? cur.up : 1;
      const fin = finalPos(p);
      const k = p.fate === "blood" ? 0 : Math.min(1, Math.max(0, (u - (p.t0 % .3)) / .7));
      pos = p.blood.map((c, j) => c + (fin[j] - c) * k);
      op = p.fate === "blood" ? .95 * (1 - u * .75) : p.fate === "bla" ? .9 : .95;
      if (step >= 2) op *= p.fate === "thy" ? 0 : .7;
    }
    if (!pos || !show){ p.el.setAttribute("opacity", 0); continue; }
    const q = proj(pos); p.el.setAttribute("cx", q[0].toFixed(1)); p.el.setAttribute("cy", q[1].toFixed(1)); p.el.setAttribute("opacity", op.toFixed(2));
    p.el.setAttribute("class", "tr " + (p.fate === "thy" && step >= 1 ? "thy" : ""));
  }
}

/* ---------- photons ---------- */
const pool = (n, make) => { const items = Array.from({ length: n }, make); let i = 0; return { take(){ for (let j = 0; j < items.length; j++){ const it = items[(i + j) % items.length]; if (!it.busy){ i = (i + j + 1) % items.length; it.busy = true; return it; } } return null; } }; };
const lines = pool(70, () => ({ el: mk("line", gP, { opacity: 0 }) }));
const hits = pool(24, () => ({ el: mk("circle", gH, { opacity: 0 }) }));
const events = [];
const release = (items) => { items.forEach((it) => { it.busy = false; it.el.setAttribute("opacity", 0); }); items.length = 0; };
const grab = (p, list) => { const it = p.take(); if (it) list.push(it); return it; };
const setLine = (el, a, b, op, cls) => { const p = proj(a), q = proj(b); el.setAttribute("x1", p[0].toFixed(1)); el.setAttribute("y1", p[1].toFixed(1)); el.setAttribute("x2", q[0].toFixed(1)); el.setAttribute("y2", q[1].toFixed(1)); el.setAttribute("opacity", op); el.setAttribute("class", cls); };
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function headFrame(which){ const phi = H.phi + (which ? Math.PI : 0); return { r: [0, Math.cos(phi), Math.sin(phi)], t: [0, -Math.sin(phi), Math.cos(phi)], R: which ? H.R2 : H.R1 }; }
function spawnPhoton(kind, which){
  const o = thyPoint(), f = headFrame(which);
  const e = { kind, o, t: 0, items: [] };
  const dr = f.R - dot(o, f.r);
  if (kind === "acc"){ e.end = o.map((v, i) => v + f.r[i] * dr); }
  else if (kind === "sc"){ e.S = [o[0] + rnd(-40, 30), o[1] + rnd(-35, 35), o[2] + rnd(-40, 10)]; e.S[2] = Math.min(e.S[2], SKIN - 5); const d2 = f.R - dot(e.S, f.r); e.end = e.S.map((v, i) => v + f.r[i] * d2); }
  else if (kind === "col"){ const tt = rnd(-HB.colT, HB.colT), aa = rnd(-HB.colA, HB.colA) * .7; e.end = [aa, f.r[1] * f.R + f.t[1] * tt, f.r[2] * f.R + f.t[2] * tt]; }
  else { let d; do { d = [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)]; } while (Math.hypot(...d) > 1 || Math.hypot(...d) < .3); d = unit(d); if (dot(d, f.r) > .5) d = d.map((v, i) => v - f.r[i] * 1.2); d = unit(d); e.end = o.map((v, i) => v + d[i] * rnd(260, 420)); }
  events.push(e);
}
function drawPhoton(e){
  release(e.items);
  const v = 420 / Math.max(1, (sim ? sim.cur.zk : 1) * .7);
  const segs = e.S ? [[e.o, e.S, "gam"], [e.S, e.end, "gam sc"]] : [[e.o, e.end, e.kind === "miss" ? "gam miss" : "gam"]];
  const lens = segs.map(([a, b]) => Math.hypot(...a.map((q, i) => q - b[i])));
  const tot = lens.reduce((a, b) => a + b, 0), s = e.t * v;
  if (s > tot + 60) return false;
  let acc = 0;
  for (let k = 0; k < segs.length; k++){ const [a, b, c] = segs[k]; if (s > acc){ const f = Math.min(1, (s - acc) / lens[k]), f0 = Math.max(0, (s - acc - 40) / lens[k]); if (f0 < 1){ const l = grab(lines, e.items); if (l) setLine(l.el, lerp3(a, b, f0), lerp3(a, b, f), e.kind === "miss" ? (.7 * (1 - s / tot)).toFixed(2) : .95, c); } } acc += lens[k]; }
  if (s > tot && e.kind !== "miss"){ const age = (s - tot) / 60; const h = grab(hits, e.items); if (h){ const q = proj(e.end); h.el.setAttribute("cx", q[0].toFixed(1)); h.el.setAttribute("cy", q[1].toFixed(1)); h.el.setAttribute("r", (2 + age * 6).toFixed(1)); h.el.setAttribute("class", e.kind === "col" ? "absorb-dot" : "hitflash"); h.el.setAttribute("opacity", (1 - age).toFixed(2)); } }
  return true;
}

/* ---------- activity model and images ---------- */
const N = 64, PX = 2.5, HALF = N * PX / 2;           // 64 × 2.5 mm = 16 cm
const MU = 0.015;                                      // linear attenuation of soft tissue at 140 keV (/mm)
const cx = (i) => -HALF + (i + .5) * PX;               // centre of voxel i
const neckIn = (y, z) => (y / X.NECK.y) ** 2 + ((z - X.NECK.zc) / X.NECK.hz) ** 2 < 1;
function activity(x, y, z){
  let a = 0;
  for (const l of X.THY.lobes){ const d = ((x - l.x) / l.ax) ** 2 + ((y - l.y) / l.ay) ** 2 + ((z - l.z) / l.az) ** 2; if (d < 1) a = Math.max(a, 1 - .25 * d); }
  const i = X.THY.isth; if (((x - i.x) / i.ax) ** 2 + ((y - i.y) / i.ay) ** 2 + ((z - i.z) / i.az) ** 2 < 1) a = Math.max(a, .7);
  for (const g of X.SAL){ if ((x - g.x) ** 2 + (y - g.y) ** 2 + (z - g.z) ** 2 < g.r * g.r) a = Math.max(a, .3); }
  if (!a && neckIn(y, z) && !((y) ** 2 + (z - 18) ** 2 < 81)) a = .035;   // background, not in the windpipe
  return a;
}
// volume[ix][iz*N+iy]
const VOL = Array.from({ length: N }, (_, ix) => { const s = new Float32Array(N * N); const x = cx(ix); for (let iz = 0; iz < N; iz++) for (let iy = 0; iy < N; iy++) s[iz * N + iy] = activity(x, cx(iy), cx(iz)); return s; });
const MASK = new Float32Array(N * N); for (let iz = 0; iz < N; iz++) for (let iy = 0; iy < N; iy++) MASK[iz * N + iy] = neckIn(cx(iy), cx(iz)) ? 1 : 0;
const fwhmAt = (d) => Math.hypot(3.8, 1.6 + 0.058 * Math.max(0, d));  // intrinsic ⊕ LEHR collimator (mm)
function blur1(a, w, h, sigPx, horiz){
  if (sigPx < .3) return a;
  const r = Math.ceil(sigPx * 3), k = []; let s = 0; for (let i = -r; i <= r; i++){ const v = Math.exp(-i * i / (2 * sigPx * sigPx)); k.push(v); s += v; }
  const out = new Float32Array(a.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){ let acc = 0; for (let i = -r; i <= r; i++){ const xx = horiz ? x + i : x, yy = horiz ? y : y + i; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; acc += a[yy * w + xx] * k[i + r]; } out[y * w + x] = acc / s; }
  return out;
}
const blur2 = (a, sig) => blur1(blur1(a, N, N, sig, true), N, N, sig, false);
// Planar anterior view: rows = x (head end at top), columns = patient's right on the left
let planarExp = null;
function planarExpected(){
  const bands = 8, img = Array.from({ length: bands }, () => new Float32Array(N * N));
  for (let ix = 0; ix < N; ix++) for (let iy = 0; iy < N; iy++){
    const y = cx(iy); const skinTop = Math.abs(y) < X.NECK.y ? X.NECK.zc + X.NECK.hz * Math.sqrt(1 - (y / X.NECK.y) ** 2) : -999;
    for (let iz = 0; iz < N; iz++){
      const a = VOL[ix][iz * N + iy]; if (!a) continue; const z = cx(iz);
      const att = Math.exp(-MU * Math.max(0, skinTop - z));
      const b = Math.min(bands - 1, Math.max(0, Math.floor((80 - z) / 20)));
      img[b][(N - 1 - ix) * N + (N - 1 - iy)] += a * att;
    }
  }
  const out = new Float32Array(N * N);
  img.forEach((im, b) => { const z = 80 - (b + .5) * 20; const d = tech.dist + Math.max(0, SKIN - z); const s = fwhmAt(d) / 2.355 / PX; const bl = blur2(im, s); for (let i = 0; i < out.length; i++) out[i] += bl[i]; });
  const sc = blur2(out, 14 / PX); for (let i = 0; i < out.length; i++) out[i] = out[i] * .85 + sc[i] * .15 + .0008; // scatter that gets into the window
  let s = 0; for (const v of out) s += v; for (let i = 0; i < out.length; i++) out[i] /= s;
  return out;
}
const poisson = (mu) => { if (mu > 30) return Math.max(0, Math.round(mu + Math.sqrt(mu) * gauss())); let L = Math.exp(-mu), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; };
const planar = new Float32Array(N * N); let planarN = 0;
function acquirePlanar(frac){ if (!planarExp) planarExp = planarExpected(); const add = Math.max(0, Math.round(tech.counts * frac - planarN)); if (!add) return; for (let i = 0; i < planar.length; i++) planar[i] += poisson(planarExp[i] * add); planarN += add; }
function resetPlanar(){ planar.fill(0); planarN = 0; }

// SPECT: each view is a projection of every transverse slice
let views = [], sino = null, spectScale = 0;
function projectView(phi, R){
  const r = [Math.cos(phi), Math.sin(phi)], t = [-Math.sin(phi), Math.cos(phi)];
  const bands = 6, bw = 160 / bands;
  const p = new Float32Array(N * N); // rows: slice ix (x), cols: u
  const band = Array.from({ length: bands }, () => new Float32Array(N * N));
  for (let ix = 0; ix < N; ix++){
    const S = VOL[ix];
    for (let iu = 0; iu < N; iu++){
      const u = cx(iu); let mu = 0;
      for (let is = 0; is < N; is++){
        const s = HALF - (is + .5) * PX;  // from the head side inward
        const y = u * t[0] + s * r[0], z = u * t[1] + s * r[1];
        const fy = (y + HALF) / PX - .5, fz = (z + HALF) / PX - .5; const iy = Math.floor(fy), iz = Math.floor(fz);
        if (iy < 0 || iz < 0 || iy >= N - 1 || iz >= N - 1) continue;
        const wy = fy - iy, wz = fz - iz, q = iz * N + iy;
        const m = MASK[q] * (1 - wy) * (1 - wz) + MASK[q + 1] * wy * (1 - wz) + MASK[q + N] * (1 - wy) * wz + MASK[q + N + 1] * wy * wz;
        mu += m * MU * PX;
        const a = S[q] * (1 - wy) * (1 - wz) + S[q + 1] * wy * (1 - wz) + S[q + N] * (1 - wy) * wz + S[q + N + 1] * wy * wz;
        if (a) band[Math.min(bands - 1, Math.floor((HALF - s) / bw))][ix * N + iu] += a * Math.exp(-mu);
      }
    }
  }
  band.forEach((b, k) => { const d = R - (HALF - (k + .5) * bw); const sg = fwhmAt(d) / 2.355 / PX; const bl = blur1(b, N, N, sg, true); for (let i = 0; i < p.length; i++) p[i] += bl[i]; });
  return p;
}
const SPECT_COUNTS = 600000;
function acquireView(k){
  const nv = tech.views, phi = (90 + 360 * k / nv) * DEG;
  const e = projectView(phi, R_SPECT);
  if (!spectScale){ let s = 0; for (const v of e) s += v; spectScale = SPECT_COUNTS / nv / s; }
  const m = new Float32Array(N * N); for (let i = 0; i < m.length; i++) m[i] = poisson(e[i] * spectScale);
  views[k] = m;
}
const IX0 = Math.round((8 + HALF) / PX - .5);          // slice through the middle of the lobes
// filtered back-projection (ramp filter with a Hann window)
let kern = null;
function kernel(){ const K = new Float32Array(2 * N - 1); for (let n = -(N - 1); n <= N - 1; n++){ let v = 0; const M = 256; for (let f = 0; f < M; f++){ const w = f / M * .5; const h = .5 + .5 * Math.cos(Math.PI * w / .5); v += 2 * w * h * Math.cos(2 * Math.PI * w * n) / M; } K[n + N - 1] = v; } return K; }
const recon = Array.from({ length: N }, () => null);
function reconSlice(ix){
  kern ||= kernel();
  const nv = tech.views, out = new Float32Array(N * N);
  for (let k = 0; k < nv; k++){
    const v = views[k]; if (!v) continue;
    const row = v.subarray(ix * N, ix * N + N), f = new Float32Array(N);
    for (let i = 0; i < N; i++){ let a = 0; for (let j = 0; j < N; j++) a += row[j] * kern[i - j + N - 1]; f[i] = a; }
    const phi = (90 + 360 * k / nv) * DEG, t = [-Math.sin(phi), Math.cos(phi)];
    for (let iz = 0; iz < N; iz++) for (let iy = 0; iy < N; iy++){ const u = cx(iy) * t[0] + cx(iz) * t[1]; const fu = (u + HALF) / PX - .5, i0 = Math.floor(fu); if (i0 < 0 || i0 >= N - 1) continue; const w = fu - i0; out[iz * N + iy] += f[i0] * (1 - w) + f[i0 + 1] * w; }
  }
  for (let i = 0; i < out.length; i++) if (out[i] < 0) out[i] = 0;
  recon[ix] = out;
}
function resetSpect(){ views = []; recon.fill(null); spectScale = 0; reconDone = 0; }
let reconDone = 0;

/* ---------- console drawing ---------- */
const cvs = { planar: $("canvas.c-planar"), proj: $("canvas.c-proj"), sino: $("canvas.c-sino"), tra: $("canvas.c-tra"), cor: $("canvas.c-cor") };
function paint(cv, data, w, h, gamma = .85, pct = .995){
  const ctx = cv.getContext("2d"), im = ctx.createImageData(w, h);
  const sorted = Array.from(data).filter((v) => v > 0).sort((a, b) => a - b); const mx = sorted.length ? sorted[Math.floor((sorted.length - 1) * pct)] : 1;
  for (let i = 0; i < w * h; i++){ const v = mx ? Math.min(255, Math.round(255 * Math.pow(Math.min(1, (data[i] || 0) / mx), gamma))) : 0; im.data[i * 4] = v; im.data[i * 4 + 1] = v; im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; }
  ctx.putImageData(im, 0, 0);
}
let consoleDirty = true, tab = "planar";
function drawConsole(){
  if (!consoleDirty) return; consoleDirty = false;
  if (tab === "planar") paint(cvs.planar, planar, N, N);
  if (tab === "spect"){
    const last = views.length ? views[views.length - 1] || views.filter(Boolean).pop() : null;
    // projection shown in the same orientation as the planar view
    if (last){ const d = new Float32Array(N * N); for (let ix = 0; ix < N; ix++) for (let iu = 0; iu < N; iu++) d[(N - 1 - ix) * N + iu] = last[ix * N + iu]; paint(cvs.proj, d, N, N); } else paint(cvs.proj, new Float32Array(N * N), N, N);
    const nv = tech.views, s = new Float32Array(N * nv); for (let k = 0; k < nv; k++){ const v = views[k]; if (!v) continue; for (let iu = 0; iu < N; iu++) s[k * N + iu] = v[IX0 * N + iu]; }
    cvs.sino.height = nv; paint(cvs.sino, s, N, nv, .8, .99);
  }
  if (tab === "slices"){
    const tr = recon[IX0], t2 = new Float32Array(N * N);
    if (tr) for (let iz = 0; iz < N; iz++) for (let iy = 0; iy < N; iy++) t2[(N - 1 - iz) * N + (N - 1 - iy)] = tr[iz * N + iy];
    paint(cvs.tra, t2, N, N, .9, .998);
    const izc = Math.round((38 + HALF) / PX - .5), c2 = new Float32Array(N * N);
    for (let ix = 0; ix < N; ix++){ const r = recon[ix]; if (!r) continue; for (let iy = 0; iy < N; iy++) c2[(N - 1 - ix) * N + (N - 1 - iy)] = (r[izc * N + iy] + r[(izc - 1) * N + iy] + r[(izc + 1) * N + iy]) / 3; }
    paint(cvs.cor, c2, N, N, .9, .998);
  }
}
function setTab(t){ tab = t; $$("[data-ctab]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ctab === t))); $$("[data-cpane]").forEach((p) => p.hidden = p.dataset.cpane !== t); consoleDirty = true; drawConsole(); }
$$("[data-ctab]").forEach((b) => b.addEventListener("click", () => setTab(b.dataset.ctab)));
const cTitle = $("[data-c-title]"), cNote = $("[data-c-note]");
const C_TITLES = ["Patient injected", "Waiting for uptake", "Positioning", "Counting", "Planar acquisition", "SPECT acquisition", "Reconstruction"];

/* ---------- end-on view (rail) ---------- */
const eo = $(".endon"), eoHeads = eo.querySelector(".eo-heads"), eoArc1 = eo.querySelector(".eo-arc1"), eoArc2 = eo.querySelector(".eo-arc2"), eoThy = eo.querySelector(".eo-thy");
const E = (y, z) => [-y, -z];   // seen from the feet: patient's right on the left
function eoHead(phi, R){
  const c = Math.cos(phi), s = Math.sin(phi), W = (r, t) => E(r * c - t * s, r * s + t * c);
  const rect = (r0, r1, t0, t1) => "M" + [W(r0, t0), W(r0, t1), W(r1, t1), W(r1, t0)].map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L") + "Z";
  return '<path class="eo-house" d="' + rect(R + HB.col, R + HB.depth, -HB.t, HB.t) + '"/><path class="eo-col" d="' + rect(R, R + HB.col, -HB.colT, HB.colT) + '"/>';
}
function arc(r, a0, a1){ if (a1 - a0 < .01) return ""; const p = (a) => E(r * Math.cos(a), r * Math.sin(a)); const q0 = p(a0), q1 = p(a1); return "M" + q0[0].toFixed(1) + " " + q0[1].toFixed(1) + "A" + r + " " + r + " 0 " + (a1 - a0 > Math.PI ? 1 : 0) + " 0 " + q1[0].toFixed(1) + " " + q1[1].toFixed(1); }
let eoKey = "";
function drawEndOn(cur, spectDone){
  const key = H.phi.toFixed(3) + H.R1.toFixed(0) + H.R2.toFixed(0) + spectDone.toFixed(3) + cur.thy.toFixed(2);
  if (key === eoKey) return; eoKey = key;
  eoHeads.innerHTML = eoHead(H.phi, H.R1) + eoHead(H.phi + Math.PI, H.R2);
  eoArc1.setAttribute("d", arc(380, Math.PI / 2, Math.PI / 2 + Math.PI * spectDone));
  eoArc2.setAttribute("d", arc(380, 1.5 * Math.PI, 1.5 * Math.PI + Math.PI * spectDone));
  eoThy.style.opacity = (.15 + cur.thy * .85).toFixed(2);
}

/* ---------- process ---------- */
const ZOOM = [{ k: 1.25, x: -380, z: 40 }, { k: 1.15, x: -350, z: 60 }, { k: 2.2, x: 0, z: 60 }, { k: 2.9, x: 0, z: 90 }, { k: 2.3, x: 0, z: 60 }, { k: 1.7, x: 0, z: 30 }, { k: 1.55, x: 0, z: 30 }];
function camera(cur){
  const zk = cur.zk, t = Math.min(1, Math.max(0, (zk - 1) / .6));
  if (zk < 1.002){ cam.removeAttribute("transform"); return; }
  const f = proj([cur.fx, 0, cur.fz]), W = DATA.W, Hh = DATA.H;
  const c0 = W / 2 + (f[0] - W / 2) * t, c1 = Hh / 2 + (f[1] - Hh / 2) * t;
  cam.setAttribute("transform", "translate(" + (W / 2).toFixed(1) + " " + (Hh / 2).toFixed(1) + ") scale(" + zk.toFixed(4) + ") translate(" + (-c0).toFixed(1) + " " + (-c1).toFixed(1) + ")");
}
const STEP_T = [6, 7, 6, 6.5, 9, 13, 8];
let orbit = 0;           // 0..1 progress of the SPECT orbit
let planarT = 0;         // 0..1 progress of the planar acquisition
let sim = null;
const minutes = (s) => Math.max(1, Math.round(s / 60));
function caption(i){
  if (i === 2) return "The patient lies on their back with the neck extended. The couch puts the neck on the rotation axis and the upper head comes down " + (tech.dist <= 20 ? "almost onto the neck (about 2 cm away)" : "to about " + tech.dist / 10 + " cm from the neck") + ". The image is sharpest close to the collimator, so the closer the better.";
  if (i === 4) return "With the head still, counts build up into one anterior image, a flat projection of the whole neck. " + Math.round(tech.counts / 1000) + " thousand counts take about " + minutes(tech.counts / 250) + " minutes here (sped up). The two lobes and isthmus appear, with the salivary glands at the top." + (tech.dist > 20 ? " At " + tech.dist / 10 + " cm the lobes look blurred: move the head closer." : "");
  if (i === 5) return "The heads move out to about " + R_SPECT / 10 + " cm from the axis to clear the shoulders and arms, which costs some sharpness. Then they turn round the neck in steps, counting at each. " + tech.views + " views with two heads means " + tech.views / 2 + " stops each; at about 20 s per stop that is about " + minutes(tech.views / 2 * 20) + " minutes.";
  if (i === 6) return "The computer combines the " + tech.views + " views to work out where the activity is in 3D, shown here by filtered back-projection (most systems now use an iterative method, OSEM). A transverse slice shows the lobes either side of the windpipe; the coronal slice looks like the planar view without the tissue in front and behind." + (tech.views <= 32 ? " With only 32 views, streaks appear." : "");
  return STEPS[i].body;
}
function onStep(i, api, user){
  cTitle.textContent = C_TITLES[i];
  if (i === 0){ tracerClock = 0; }
  if (i < 4){ resetPlanar(); planarT = 0; }
  if (i < 5){ resetSpect(); orbit = 0; }
  if (i === 4 && user) { resetPlanar(); planarT = 0; }
  if (i === 5){ if (planarN < tech.counts) acquirePlanar(1); planarT = 1; if (user){ resetSpect(); orbit = 0; } }
  if (i === 6){ if (planarN < tech.counts) acquirePlanar(1); planarT = 1; for (let k = 0; k < tech.views; k++) if (!views[k]) acquireView(k); orbit = 1; }
  setTab(i <= 4 ? "planar" : i === 5 ? "spect" : "slices");
  cNote.textContent = i <= 1 ? "No counts yet: the camera waits until the tracer has reached the thyroid." : i <= 3 ? "Anterior planar view: ready to acquire." : "";
}
function onFrame(dt, calm, api){
  const cur = api.cur, step = api.step;
  camera(cur);
  if (step === 0) tracerClock += dt;
  tracer(dt, step, cur);
  // head targets
  let R1 = R_PARK, R2 = R_PARK, phi = 90 * DEG;
  if (step >= 2 && step <= 4){ R1 = SKIN + tech.dist; R2 = R_LOW; }
  if (step >= 5){ R1 = R2 = R_SPECT; }
  if (step === 5 && dt > 0 && api.playing){
    const before = orbit; orbit = Math.min(1, orbit + dt / (STEP_T[5] - 2.2) * (H.R1 > R_SPECT - 8 ? 1 : 0));
    const nv = tech.views, half = nv / 2;
    const k0 = Math.floor(before * half), k1 = Math.floor(orbit * half);
    for (let k = k0; k < Math.min(k1, half); k++){ if (!views[k]) acquireView(k); if (!views[k + half]) acquireView(k + half); consoleDirty = true; }
  }
  if (step >= 5){ const half = tech.views / 2, k = orbit * half, kk = Math.floor(k), fr = k - kk; const move = Math.min(1, fr / .35); phi = (90 + 180 * Math.min(half, kk + (1 - Math.cos(Math.PI * move)) / 2) / half) * DEG; }
  const ease = calm ? 1 : 1 - Math.exp(-dt / .45);
  H.R1 += (R1 - H.R1) * ease; H.R2 += (R2 - H.R2) * ease; if (step < 5) H.phi += (phi - H.phi) * ease; else H.phi = phi;
  drawHeads();
  // photons
  if (!calm && dt > 0){
    const rates = step === 3 ? { acc: 1.1, col: 2.6, miss: 5, sc: .5 } : step === 4 ? { acc: 2, col: 2, miss: 2.5, sc: .4 } : step === 5 ? { acc: 1.6, col: 1.2, miss: 1.5, sc: .3 } : null;
    if (rates) for (const kd in rates){ if (Math.random() < rates[kd] * dt) spawnPhoton(kd, step === 5 && Math.random() < .5 ? 1 : 0); }
  }
  for (let i = events.length - 1; i >= 0; i--){ const e = events[i]; e.t += dt; if (step < 3 || !drawPhoton(e)){ release(e.items); events.splice(i, 1); } }
  // acquisitions
  if (step === 4 && dt > 0 && api.playing){ planarT = Math.min(1, planarT + dt / (STEP_T[4] - 1.5)); acquirePlanar(planarT); consoleDirty = true; }
  if (step === 6 && reconDone < N){ for (let j = 0; j < 4 && reconDone < N; j++) reconSlice(reconDone++); consoleDirty = true; }
  drawConsole();
  drawEndOn(cur, step >= 5 ? orbit : 0);
  if (step === 4 && api.playing) cNote.textContent = Math.round(planarN / 1000) + " k counts · anterior · 64 × 64";
  if (step === 5) cNote.textContent = "View " + Math.min(tech.views, Math.floor(orbit * tech.views / 2) * 2) + " of " + tech.views + " · top: latest view · bottom: sinogram of one slice";
  if (step === 6) cNote.textContent = "Left: transverse slice (seen from the feet) · right: coronal slice";
}

/* ---------- controls ---------- */
const seg = (attr, key, after) => $$("[" + attr + "]").forEach((b) => b.addEventListener("click", () => { tech[key] = +b.getAttribute(attr); $$("[" + attr + "]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); after && after(); sim && sim.refresh(); }));
seg("data-dist", "dist", () => { planarExp = null; const f = planarT; resetPlanar(); if (f > 0) acquirePlanar(f); consoleDirty = true; });
seg("data-cnt", "counts", () => { const f = planarT; resetPlanar(); if (f > 0) acquirePlanar(f); consoleDirty = true; });
seg("data-views", "views", () => { const st = sim ? sim.step : 0; resetSpect(); if (st === 6){ for (let k = 0; k < tech.views; k++) acquireView(k); orbit = 1; } else if (st === 5) orbit = 0; consoleDirty = true; eoKey = ""; });

sim = window.simClin = SimEngine({
  root: R0,
  data: DATA,
  channels: { zk: 1.25, fx: -380, fz: 40, up: 0, thy: 0, sal: 0, syr: 1 },
  targets: ZOOM.map((z, i) => ({ zk: z.k, fx: z.x, fz: z.z, up: i >= 1 ? 1 : 0, thy: i >= 1 ? 1 : 0, sal: i >= 1 ? 1 : 0, syr: i === 0 ? 1 : 0 })),
  taus: { zk: .8, fx: .8, fz: .8, up: 1.8, thy: 1.8, sal: 1.8, syr: .6 },
  stepTime: (i) => STEP_T[i],
  holdLast: 5,
  caption,
  onStep,
  onFrame,
  readout: (api) => "Tc-99m pertechnetate · ≈ 80 MBq · LEHR · " + (api.step === 5 || api.step === 6 ? tech.views + " views" : "anterior"),
  busy: () => true,
});
})();
