/* Detector mode device script. Runs in the browser; DATA_DET is inlined by build.mjs. */
(() => {
const DATA = DATA_DET;
const { X, STEPS } = DATA;
const R = document.querySelector('[data-mode="detector"]');
const $ = (s) => R.querySelector(s), $$ = (s) => [...R.querySelectorAll(s)];
const NS = "http://www.w3.org/2000/svg";
const cam = $(".cam");
const proj = (p) => [X.O[0] + p[0] * X.ex[0] + p[1] * X.ey[0] + p[2] * X.ez[0], X.O[1] + p[0] * X.ex[1] + p[1] * X.ey[1] + p[2] * X.ez[1]];
const mk = (tag, parent, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const [a, v] of Object.entries(attrs)) el.setAttribute(a, v); parent.appendChild(el); return el; };
const Z = X.Z;
const rnd = (a, b) => a + Math.random() * (b - a);
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const WIN = { "15": [129.5, 150.5], "20": [126, 154], open: [40, 190] };
const tech = { win: "20", medium: "water", pace: "one" };

/* ---------- physics model shared by the drawn events and the fast acquisition ---------- */
const NPE = 550;                 // photoelectrons for a 140 keV event summed over all tubes (≈ 10 % FWHM)
const LAMBDA = 19;               // light-spread length on the photocathode plane (mm): ≈ crystal + light guide thickness
const PM = X.PMTS;
function tubeShares(x, y){
  const w = PM.map((p) => 1 / Math.pow(1 + ((p.x - x) ** 2 + (p.y - y) ** 2) / (LAMBDA * LAMBDA), 1.5));
  const s = w.reduce((a, b) => a + b, 0);
  return w.map((v) => v / s);
}
function poisson(mu){ if (mu > 25) return Math.max(0, Math.round(mu + Math.sqrt(mu) * gauss())); let L = Math.exp(-mu), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }
function anger(x, y, E){
  const sh = tubeShares(x, y);
  const n = sh.map((f) => poisson(f * NPE * E / 140));
  const sum = n.reduce((a, b) => a + b, 0) || 1;
  const cx = n.reduce((a, v, i) => a + v * PM[i].x, 0) / sum, cy = n.reduce((a, v, i) => a + v * PM[i].y, 0) / sum;
  // linearity correction (as real systems apply): undo the pull toward tube centres approximately
  return { n, sum, X: cx, Y: cy, E: sum / NPE * 140 };
}
const comptonE = (E, th) => E / (1 + (E / 511) * (1 - Math.cos(th)));
function scatterAngle(){ // forward-peaked, rough Klein–Nishina shape at 140 keV
  for (;;){ const c = rnd(-1, 1); const th = Math.acos(c); const r = comptonE(140, th) / 140; const kn = r * r * (r + 1 / r - Math.sin(th) ** 2) / 2; if (Math.random() < kn) return th; }
}
// sample points inside the lobes and isthmus
function lobePoint(front){
  if (Math.random() < .1){ return [rnd(-12, 12), rnd(-29, -23), X.LOBES[0].z - 5 + rnd(-3, 3)]; }
  const l = X.LOBES[Math.random() < .5 ? 0 : 1];
  for (;;){ const t = Math.random(); const s = t * 42; const r = 9.4 * Math.sin(Math.PI * t) ** .6; const a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r;
    const p = [l.x + Math.cos(a) * q, l.y0 - s, l.z + Math.sin(a) * q]; if (!front) return p; if (p[1] > -14) { p[1] = -2; return p; } }
}

/* ---------- fast acquisition (true rate, sped up) ---------- */
const IMG = 64, IX0 = -64, IX1 = 64, IY0 = -86, IY1 = 42; // image field (mm)
const img = new Float32Array(IMG * IMG);
const spec = new Float32Array(76); // 40..192 keV, 2 keV bins
let counts = 0, total = 0;
function acquireOne(){
  const scatter = Math.random() < (tech.medium === "water" ? .34 : .03);
  let p = lobePoint(false), E = 140;
  if (scatter){ const th = scatterAngle(); E = comptonE(140, th); p = [p[0] + gauss() * 22, p[1] + gauss() * 22, p[2]]; }
  const sigXY = 3.4; // system resolution at about 9 cm, as a standard deviation (≈ 8 mm FWHM)
  const xm = p[0] + gauss() * sigXY, ym = p[1] + gauss() * sigXY;
  const Em = E * (1 + gauss() * Math.sqrt(140 / E) * .1 / 2.355 * Math.sqrt(140 / 140));
  const b = Math.floor((Em - 40) / 2); if (b >= 0 && b < spec.length) spec[b]++;
  total++;
  const [lo, hi] = WIN[tech.win];
  if (Em < lo || Em > hi) return;
  const ix = Math.floor((xm - IX0) / (IX1 - IX0) * IMG), iy = Math.floor((IY1 - ym) / (IY1 - IY0) * IMG);
  if (ix >= 0 && ix < IMG && iy >= 0 && iy < IMG){ img[iy * IMG + ix]++; counts++; }
}
function resetAcq(){ img.fill(0); spec.fill(0); counts = 0; total = 0; }

/* ---------- result views ---------- */
const cv = $("canvas.img"), cx2 = cv.getContext("2d"), idata = cx2.createImageData(IMG, IMG);
let mark = null;
function drawImage(){
  let mx = 0; for (let i = 0; i < img.length; i++) if (img[i] > mx) mx = img[i];
  const d = idata.data;
  for (let i = 0; i < img.length; i++){ const v = mx ? Math.min(255, Math.round(255 * Math.pow(img[i] / mx, .8))) : 0; d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  if (mark && mark.age < .9){ const ix = Math.floor((mark.x - IX0) / (IX1 - IX0) * IMG), iy = Math.floor((IY1 - mark.y) / (IY1 - IY0) * IMG); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++){ const q = ((iy + dy) * IMG + ix + dx) * 4; if (q >= 0 && q < d.length && Math.abs(dx) + Math.abs(dy) === 1){ d[q] = 255; d[q + 1] = 176; d[q + 2] = 46; } } }
  cx2.putImageData(idata, 0, 0);
}
const spSvg = $(".spec"), spPath = $(".spec .hist"), spWin = $(".spec .win"), spDot = $(".spec .ev"), spWinL = $(".spec .winlab");
const SP = { x0: 6, x1: 194, y0: 104, y1: 10 };
const eX = (E) => SP.x0 + (E - 40) / 152 * (SP.x1 - SP.x0);
function drawSpec(){
  let mx = 1; for (const v of spec) mx = Math.max(mx, v);
  const pts = [];
  for (let i = 0; i < spec.length; i++){ const x0 = eX(40 + i * 2), x1 = eX(42 + i * 2), y = SP.y0 - spec[i] / mx * (SP.y0 - SP.y1); pts.push(x0.toFixed(1) + " " + y.toFixed(1), x1.toFixed(1) + " " + y.toFixed(1)); }
  spPath.setAttribute("d", "M" + SP.x0 + " " + SP.y0 + "L" + pts.join("L") + "L" + SP.x1 + " " + SP.y0 + "Z");
  const [lo, hi] = WIN[tech.win];
  spWin.setAttribute("x", eX(Math.max(40, lo)).toFixed(1)); spWin.setAttribute("width", (eX(Math.min(192, hi)) - eX(Math.max(40, lo))).toFixed(1));
  spWinL.textContent = tech.win === "open" ? "window open" : (tech.win + " % window");
  if (mark && mark.age < 1.4){ spDot.setAttribute("cx", eX(mark.E).toFixed(1)); spDot.setAttribute("cy", 18); spDot.setAttribute("opacity", Math.max(0, 1 - mark.age / 1.4).toFixed(2)); spDot.setAttribute("class", "ev " + (mark.ok ? "ok" : "bad")); }
  else spDot.setAttribute("opacity", 0);
}

/* ---------- PMT map inset ---------- */
const map = $(".hexmap"), mapG = map.querySelector(".tubes");
const MS = .3; // px per mm
const mapXY = (x, y) => [110 + x * MS, 76 - y * MS];
const glows = PM.map((p) => { const [a, b] = mapXY(p.x, p.y); mk("circle", mapG, { class: "t", cx: a, cy: b, r: X.R_PMT * MS, ...(Math.abs(p.y) < 1 ? { "data-row0": "" } : {}) }); return mk("circle", mapG, { class: "glow", cx: a, cy: b, r: X.R_PMT * MS * .82, opacity: 0 }); });
const cross = map.querySelector(".cross"), truth = map.querySelector(".truth");
let mapState = null;
function drawMap(dt){
  if (!mapState){ glows.forEach((g) => g.setAttribute("opacity", 0)); cross.setAttribute("opacity", 0); truth.setAttribute("opacity", 0); return; }
  mapState.age += dt;
  const fade = Math.max(0, 1 - Math.max(0, mapState.age - 2.2) / 1.2);
  const mx = Math.max(...mapState.n) || 1;
  glows.forEach((g, i) => g.setAttribute("opacity", (fade * Math.pow(mapState.n[i] / mx, .7) * Math.min(1, mapState.age / .3)).toFixed(2)));
  const show = mapState.age > .5 ? fade : 0;
  const [a, b] = mapXY(mapState.X, mapState.Y), [c, d] = mapXY(mapState.tx, mapState.ty);
  cross.setAttribute("d", `M${a - 6} ${b}H${a + 6}M${a} ${b - 6}V${b + 6}`); cross.setAttribute("opacity", show.toFixed(2));
  truth.setAttribute("cx", c); truth.setAttribute("cy", d); truth.setAttribute("opacity", (fade * .9).toFixed(2));
}

/* ---------- drawn events (a slowed sample) ---------- */
const gG = $(".fx-gamma"), gIn = $(".fx-in"), gW = $(".fx-wire");
const pool = (n, make) => { const items = Array.from({ length: n }, make); return { items, take(){ for (const it of items){ if (!it.busy){ it.busy = true; return it; } } return null; } }; };
const lines = pool(60, () => ({ el: mk("line", gG, { opacity: 0 }) }));
const stops = pool(20, () => ({ el: mk("circle", gG, { opacity: 0 }) }));
const bursts = pool(16, () => ({ el: mk("path", gG, { opacity: 0, class: "absorb" }) }));
const flashes = pool(8, () => ({ el: mk("circle", gIn, { class: "flash", opacity: 0 }) }));
const dots = pool(480, () => ({ el: mk("circle", gIn, { opacity: 0 }) }));
const pulses = pool(40, () => ({ el: mk("circle", gW, { class: "pulse", opacity: 0 }) }));
const pcs = $$(".pc");
const faceGlow = X.CUT_ROW.map((p) => { const ring = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.283; return proj([p.x + Math.cos(a) * 16, Math.sin(a) * 8 - 2, Z.pm0 + 3]); }); return mk("path", gIn, { class: "faceglow", d: "M" + ring.map((q) => q[0].toFixed(1) + " " + q[1].toFixed(1)).join("L") + "Z", opacity: 0 }); });
let glowState = null;
const events = [];
const release = (items) => { items.forEach((it) => { it.busy = false; it.el.setAttribute("opacity", 0); }); items.length = 0; };
const grab = (p, list) => { const it = p.take(); if (it) list.push(it); return it; };
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const setLine = (el, a, b, op, cls) => { const p = proj(a), q = proj(b); el.setAttribute("x1", p[0].toFixed(2)); el.setAttribute("y1", p[1].toFixed(2)); el.setAttribute("x2", q[0].toFixed(2)); el.setAttribute("y2", q[1].toFixed(2)); el.setAttribute("opacity", op); el.setAttribute("class", cls); };
const setDot = (el, p, r, cls, op) => { const q = proj(p); el.setAttribute("cx", q[0].toFixed(2)); el.setAttribute("cy", q[1].toFixed(2)); el.setAttribute("r", r); el.setAttribute("class", cls); el.setAttribute("opacity", op); };
const holeNear = (x) => X.HOLES.reduce((b, c) => Math.abs(c - x) < Math.abs(b - x) ? c : b, X.HOLES[0]);
function spawn(kind){
  const o = lobePoint(true); o[1] = -2; // drawn photons travel in the cut plane, so they line up with the septa you can see
  if (sim && sim.step >= 2 && sim.step <= 4 && (kind === "hit" || kind === "thru")) o[0] = Math.sign(o[0] || 1) * rnd(8, 22);
  const e = { kind, t: 0, o, items: [] };
  if (kind === "hit" || kind === "scat" || kind === "thru"){
    let from = o;
    if (kind === "scat"){ e.S = [o[0] + rnd(-40, 40), o[1] * .3 - rnd(2, 8), rnd(X.PH.z0 + 8, X.PH.z1 - 6)]; from = e.S; e.E = comptonE(140, rnd(.6, 1.6)); }
    const xh = holeNear(from[0]) + rnd(-1.2, 1.2);
    if (kind === "scat") e.S[0] = xh; else e.o = [xh, o[1], o[2]];
    const start = kind === "scat" ? e.S : e.o;
    e.entry = [xh, start[1], Z.col0];
    e.hit = [xh, start[1], rnd(Z.x0 + .8, Z.x1 - .8)];
    e.E = e.E || 140;
    const a = anger(xh, start[1], e.E);
    e.ang = a; e.tx = xh; e.ty = start[1];
    e.ok = a.E >= WIN[tech.win][0] && a.E <= WIN[tech.win][1];
    // drawn light goes to the cut row of tubes (the ones you can see)
    const row = X.CUT_ROW.map((p) => 1 / Math.pow(1 + ((p.x - xh) ** 2 + (start[1] - 0) ** 2) / (LAMBDA * LAMBDA), 1.5));
    const s = row.reduce((x, y) => x + y, 0); e.row = row.map((v) => v / s);
    e.best = e.row.indexOf(Math.max(...e.row));
    e.light = Array.from({ length: 36 }, () => { let r = Math.random(), i = 0; while (i < e.row.length - 1 && r > e.row[i]){ r -= e.row[i]; i++; } return [X.CUT_ROW[i].x + rnd(-14, 14), i]; });
  } else if (kind === "sept"){
    const sgn = Math.random() < .5 ? -1 : 1, tn = Math.tan(rnd(.3, .85)) * sgn;
    const xe = o[0] + tn * (Z.col0 - o[2]);
    const c = holeNear(xe);
    let zs = Z.col0;
    if (Math.abs(xe - c) < X.HOLE / 2){ const edge = c + Math.sign(tn) * X.HOLE / 2; zs = Math.min(Z.col1 - 2, (edge - xe) / tn); }
    e.stop = [xe + tn * zs, o[1], zs];
  } else {
    const a = rnd(0, 6.283), up = rnd(-.9, .25);
    e.d = [Math.cos(a) * Math.sqrt(1 - up * up), Math.sin(a) * Math.sqrt(1 - up * up) * .3, up];
    e.len = rnd(80, 160);
  }
  events.push(e);
}
const zoomNow = () => sim ? sim.cur.zk : 1;
function drawEvent(e, dt){
  release(e.items);
  const v = 300 / Math.max(1, zoomNow() * .8);
  let t = e.t;
  if (e.kind === "miss"){
    const s = t * v; if (s > e.len) return false;
    const l = grab(lines, e.items); if (l) setLine(l.el, e.o.map((q, i) => q + e.d[i] * Math.max(0, s - 18)), e.o.map((q, i) => q + e.d[i] * s), (.7 * (1 - s / e.len)).toFixed(2), "gam miss");
    return true;
  }
  if (e.kind === "sept"){
    const L = Math.hypot(...e.stop.map((q, i) => q - e.o[i])), s = t * v;
    if (s < L){ const l = grab(lines, e.items); if (l) setLine(l.el, lerp3(e.o, e.stop, Math.max(0, (s - 20) / L)), lerp3(e.o, e.stop, s / L), .95, "gam"); return true; }
    const age = (s - L) / v; if (age > 1.1) return false;
    // the photon stops dead in the lead: its track pulls into the wall and a burst marks the absorption
    const tail = Math.max(0, 1 - Math.max(0, 20 - age * 80) / L);
    if (age < .3){ const l = grab(lines, e.items); if (l) setLine(l.el, lerp3(e.o, e.stop, tail), e.stop, .95, "gam"); }
    const d = grab(stops, e.items); if (d) setDot(d.el, e.stop, (1.1 + Math.min(age, .25) * 3).toFixed(2), "absorb-dot", Math.max(0, 1 - Math.max(0, age - .5) / .6).toFixed(2));
    const b = grab(bursts, e.items); if (b){ const q = proj(e.stop), r = (1.5 + age * 9).toFixed(2); let p2 = ""; for (let i = 0; i < 8; i++){ const a = i * Math.PI / 4 + .3; p2 += "M" + (q[0] + Math.cos(a) * r * .45).toFixed(2) + " " + (q[1] + Math.sin(a) * r * .45).toFixed(2) + "L" + (q[0] + Math.cos(a) * r).toFixed(2) + " " + (q[1] + Math.sin(a) * r).toFixed(2); } b.el.setAttribute("d", p2); b.el.setAttribute("opacity", Math.max(0, 1 - age / .8).toFixed(2)); }
    return true;
  }
  // hit / scat / thru: path segments
  const segs = e.kind === "scat" ? [[e.o, e.S, "gam"], [e.S, e.entry, "gam sc"], [e.entry, e.hit, "gam sc"]] : [[e.o, e.entry, "gam"], [e.entry, e.hit, "gam"]];
  const lens = segs.map(([a, b]) => Math.hypot(...a.map((q, i) => q - b[i])));
  const Ltot = lens.reduce((a, b) => a + b, 0);
  let s = t * v;
  if (e.kind === "thru"){
    const top = [e.hit[0], e.hit[1], Z.lg1 + 40];
    const L2 = Ltot + (top[2] - e.hit[2]); if (s > L2) return false;
    const head = s < Ltot ? null : lerp3(e.hit, top, (s - Ltot) / (top[2] - e.hit[2]));
    let acc = 0; for (let k = 0; k < segs.length; k++){ const [a, b, c] = segs[k]; if (s > acc){ const f = Math.min(1, (s - acc) / lens[k]); const l = grab(lines, e.items); if (l) setLine(l.el, lerp3(a, b, Math.max(0, (s - acc - 24) / lens[k])), lerp3(a, b, f), .9, c); } acc += lens[k]; }
    if (head){ const l = grab(lines, e.items); if (l) setLine(l.el, e.hit, head, (.8 * (1 - (s - Ltot) / (top[2] - e.hit[2]))).toFixed(2), "gam"); }
    return true;
  }
  if (s < Ltot){
    let acc = 0;
    for (let k = 0; k < segs.length; k++){ const [a, b, c] = segs[k]; if (s > acc){ const f = Math.min(1, (s - acc) / lens[k]); const l = grab(lines, e.items); if (l) setLine(l.el, lerp3(a, b, Math.max(0, (s - acc - 24) / lens[k])), lerp3(a, b, f), .95, c); } acc += lens[k]; }
    if (e.S && s > lens[0] && s < lens[0] + 20){ const d = grab(stops, e.items); if (d) setDot(d.el, e.S, 2.2, "glint", .9); }
    return true;
  }
  t -= Ltot / v;
  const TF = .5, TL = .7, TS = .13, TW = .9;
  if (!e.mapped){ e.mapped = true; mapState = { n: e.ang.n, X: e.ang.X, Y: e.ang.Y, tx: e.tx, ty: e.ty, age: 0 }; }
  if (t < TF){ const f = grab(flashes, e.items); if (f) setDot(f.el, e.hit, (2 + t / TF * 15 * (e.E / 140)).toFixed(2), "flash", (1 - t / TF).toFixed(2)); }
  if (t < TL){
    const u = t / TL;
    for (const [lx, i] of e.light){ const target = [lx, -2, Z.pm0 + 1.8]; const d = grab(dots, e.items); if (d) setDot(d.el, lerp3(e.hit, target, Math.min(1, u * 1.1)), 1.25, "lt", u < .96 ? .95 : 0); }
    if (u > .6) glowState = { row: e.row, age: 0 };
    return true;
  }
  t -= TL;
  // electron cascade in every tube that saw light; dots and brightness follow each tube's share
  const F = X.PF;
  const nodes = [[0, 2.2], [0, 32], ...X.DYN.map((d) => d.face), [0, 63.6]];
  const stages = nodes.length - 1;
  if (t < stages * TS){
    const j = Math.floor(t / TS), fr = (t - j * TS) / TS, wmax = Math.max(...e.row);
    e.row.forEach((w, ti) => {
      const rel = w / wmax; if (rel < .08) return;
      const bx = X.CUT_ROW[ti].x;
      const inP = (u, s2) => [F.o[0] + bx + F.a[0] * s2 + F.u[0] * u, F.o[1] + F.a[1] * s2 + F.u[1] * u, F.o[2] + F.a[2] * s2 + F.u[2] * u];
      const m = Math.max(1, Math.min(18, Math.round((1 + 2 * rel) * Math.pow(1.5, j) * rel)));
      const op = (.2 + .8 * rel).toFixed(2), r = (.45 + .45 * rel).toFixed(2);
      for (let q = 0; q < m; q++){ const j1 = ((q * 7919 + ti * 31) % 100) / 100 - .5, j2 = ((q * 104729 + ti * 17) % 100) / 100 - .5; const a = nodes[j], b = nodes[j + 1]; const d = grab(dots, e.items); if (d) setDot(d.el, inP(a[0] + (b[0] - a[0]) * fr + j1 * (j < 2 ? 16 : 2.4), a[1] + (b[1] - a[1]) * fr + j2 * 1.2), r, "el", op); }
    });
    return true;
  }
  t -= stages * TS;
  if (t < TW){
    e.row.forEach((w, i) => { if (w < .06) return; const path = X.WIRES[i]; const pt = path[Math.min(path.length - 1, Math.floor(t / TW * path.length))]; const pl = grab(pulses, e.items); if (pl){ pl.el.setAttribute("cx", pt[0]); pl.el.setAttribute("cy", pt[1]); pl.el.setAttribute("r", (.8 + w * 4).toFixed(2)); pl.el.setAttribute("opacity", 1); } });
    return true;
  }
  if (!e.done){ e.done = true; mark = { x: e.ang.X, y: e.ang.Y, E: e.ang.E, ok: e.ok, age: 0 }; if (e.ok){ /* the drawn event also counts */ } }
  return false;
}

/* ---------- zoom ---------- */
const ZOOM = [
  { k: 1, x: 0, z: 70 }, { k: 2.7, x: 0, z: 8 }, { k: 3.6, x: 0, z: 40 }, { k: 2.1, x: 0, z: 68 },
  { k: 2.7, x: 0, z: 96 }, { k: 1, x: 0, z: 70 }, { k: 1, x: 0, z: 70 }, { k: 1, x: 0, z: 70 },
];
function camera(cur){
  const zk = cur.zk, t = Math.min(1, Math.max(0, (zk - 1) / 1.2));
  if (zk < 1.002){ cam.removeAttribute("transform"); return; }
  const f = proj([cur.fx, -6, cur.fz]);
  const W = DATA.W, H = DATA.H;
  const cx = W / 2 + (f[0] - W / 2) * t, cy = H / 2 + (f[1] - H / 2) * t;
  cam.setAttribute("transform", "translate(" + (W / 2).toFixed(2) + " " + (H / 2).toFixed(2) + ") scale(" + zk.toFixed(4) + ") translate(" + (-cx).toFixed(2) + " " + (-cy).toFixed(2) + ")");
}

/* ---------- pacing ---------- */
// per step: spawn rate (events/s) by kind, and how many full chains may run at once
const PACE = [
  { hit: .5, sept: 1.2, miss: 5, scat: 0, thru: 0, live: 3 },
  { hit: .9, sept: 1.6, miss: .6, scat: 0, thru: 0, live: 3 },
  { hit: .7, sept: .4, miss: 0, scat: 0, thru: .12, live: 2 },
  { hit: .45, sept: 0, miss: 0, scat: 0, thru: 0, live: 1 },
  { hit: .4, sept: 0, miss: 0, scat: 0, thru: 0, live: 1 },
  { hit: .45, sept: .3, miss: 1, scat: 0, thru: 0, live: 1 },
  { hit: .45, sept: .3, miss: 1, scat: .4, thru: 0, live: 1 },
  { hit: 1.3, sept: 1, miss: 3, scat: .5, thru: .05, live: 4 },
];
const clocks = { hit: 0, sept: 0, miss: 0, scat: 0, thru: 0 };
const RATE = [0, 400, 400, 400, 400, 600, 1500, 9000]; // fast-acquisition events per second shown (sped up)
let sim = null;

function caption(i){
  const w = WIN[tech.win];
  if (i === 6) return "Z is compared with the energy window, here " + (tech.win === "open" ? "wide open, so everything is accepted" : tech.win + " % (" + w[0] + "–" + w[1] + " keV) around the 140 keV photopeak") + ". Photons that scattered " + (tech.medium === "water" ? "in the water round the phantom" : "on the way") + " lost energy, so their Z is low" + (tech.win === "open" ? "; with the window open they are kept, in the wrong place, and the image fogs." : " and they are rejected (red), because their position would be wrong. Events inside the window are accepted (green).");
  if (i === 7) return "Each accepted event adds one count to the pixel at its X, Y. Count by count the two lobes appear: about " + (Math.round(counts / 1000) || "a few") + (counts >= 1000 ? " thousand" : "") + " counts so far. With few counts the image is grainy (quantum mottle); it smooths out as counts build up." + (tech.win === "open" ? " With the window open, scatter fogs the space between the lobes." : "");
  return STEPS[i].body;
}

function onFrame(dt, calm, api){
  const cur = api.cur, step = api.step;
  camera(cur);
  if (!calm && dt > 0){
    const pace = PACE[step], many = tech.pace === "many";
    const live = () => events.filter((e) => e.kind === "hit" || e.kind === "scat").length;
    for (const kind in clocks){
      let r = pace[kind] * (many ? 2.4 : 1);
      if (kind === "scat" && tech.medium !== "water") r *= .15;
      clocks[kind] += dt * r;
      while (clocks[kind] >= 1){
        clocks[kind] -= 1;
        if ((kind === "hit" || kind === "scat") && live() >= (many ? pace.live + 3 : pace.live)) { clocks[kind] = .6; break; }
        spawn(kind);
      }
    }
    const n = poisson(RATE[step] * dt);
    for (let i = 0; i < n; i++) acquireOne();
  }
  for (let i = events.length - 1; i >= 0; i--){ const e = events[i]; e.t += dt; if (!drawEvent(e, dt)){ release(e.items); events.splice(i, 1); } }
  if (mark) mark.age += dt;
  drawMap(dt);
  if (glowState){ glowState.age += dt; const mx = Math.max(...glowState.row); const f = Math.max(0, 1 - Math.max(0, glowState.age - 1.6) / .8); faceGlow.forEach((g, i) => g.setAttribute("opacity", (f * Math.pow(glowState.row[i] / mx, .8) * .95).toFixed(2))); if (f <= 0) glowState = null; }
  else faceGlow.forEach((g) => g.setAttribute("opacity", 0));
  drawSpec(); drawImage();
  if (step === 7 && Math.floor(counts / 1000) !== api._k){ api._k = Math.floor(counts / 1000); $("[data-st-body]").textContent = caption(7); }
}

/* ---------- controls ---------- */
const seg = (attr, key, after) => $$("[" + attr + "]").forEach((b) => b.addEventListener("click", () => { tech[key] = b.getAttribute(attr); $$("[" + attr + "]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); after && after(); sim && sim.refresh(); }));
seg("data-win", "win", () => { resetKeep(); });
seg("data-med", "medium", () => { R.querySelector(".stage").toggleAttribute("data-water", tech.medium === "water"); resetKeep(); });
seg("data-pace", "pace");
function resetKeep(){ resetAcq(); }
R.querySelector(".stage").toggleAttribute("data-water", tech.medium === "water");

sim = window.simDet = SimEngine({
  root: R,
  data: DATA,
  autoplay: false,
  channels: { zk: 1, fx: 0, fz: 70, map: 0 },
  targets: ZOOM.map((z, i) => ({ zk: z.k, fx: z.x, fz: z.z, map: i >= 3 ? 1 : 0 })),
  taus: { zk: .7, fx: .7, fz: .7, map: .4 },
  stepSeconds: 7.5,
  holdLast: 6,
  caption,
  onStep: (i) => { if (i === 0) resetAcq(); for (const kd in clocks) if (PACE[i][kd] > 0) clocks[kd] = Math.max(clocks[kd], .98); },
  onFrame,
  readout: (api) => "Tc-99m · 140 keV · " + (tech.win === "open" ? "window open" : tech.win + " % window") + " · " + (tech.medium === "water" ? "phantom in water" : "phantom in air"),
  busy: () => true,
});
})();
