// Created by Jamie Farshadi (jamie.farshadi@nhs.net)
/* ===== Figure: rotating drum, beam, couch and patient motion, helix trace, lasers, slice stack ===== */
const X = DATA.X;
const NS = "http://www.w3.org/2000/svg";
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const mk = (tag, parent, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const [a, v] of Object.entries(attrs)) el.setAttribute(a, v); parent && parent.appendChild(el); return el; };
const P2 = (p) => [X.O[0] + p[0] * X.ex[0] + p[1] * X.ey[0] + p[2] * X.ez[0], X.O[1] + p[0] * X.ex[1] + p[1] * X.ey[1] + p[2] * X.ez[1]];
const OFF = (d) => [d[0] * X.ex[0] + d[1] * X.ey[0] + d[2] * X.ez[0], d[0] * X.ex[1] + d[1] * X.ey[1] + d[2] * X.ez[1]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const f1 = (n) => n.toFixed(1);
const ptsD = (pts, close = true) => "M" + pts.map((p) => f1(p[0]) + " " + f1(p[1])).join("L") + (close ? "Z" : "");
const ZI = Wd.ZI, ISO = [0, 0, ZI];
function newell(pts){ let x = 0, y = 0, z = 0; for (let i = 0; i < pts.length; i++){ const a = pts[i], b = pts[(i + 1) % pts.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); } const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
function tone(n){ const l = dot3(n, X.L) / Math.hypot(...X.L); let t = 0; while (t < X.BANDS.length && l >= X.BANDS[t]) t++; return t; }
const rotW = (x, p, q, th) => { const s = Math.sin(th), c = Math.cos(th); return [x, p * s + q * c, ZI + p * c - q * s]; };

/* ---------- rotor ---------- */
const ROTOR_IDS = [...new Set(X.ROTOR.map((c) => c.part))];
const RG = {};
for (const id of ROTOR_IDS) RG[id] = { back: mk("g", $(".rotor-back"), { class: "part", "data-part": id }), front: mk("g", $(".rotor-front"), { class: "part", "data-part": id }) };
const rotorLast = {};
function renderRotor(th){
  const buckets = {};
  const comps = [];
  for (const c of X.ROTOR){
    const lo = c.poly.map(([p, q]) => rotW(c.x0, p, q, th)), hi = c.poly.map(([p, q]) => rotW(c.x1, p, q, th));
    const all = lo.concat(hi), n = c.poly.length;
    const cen = all.reduce((m, p) => [m[0] + p[0] / all.length, m[1] + p[1] / all.length, m[2] + p[2] / all.length], [0, 0, 0]);
    const faces = [];
    const orient = (pts) => { let nn = newell(pts); const fc = pts.reduce((m, p) => [m[0] + p[0] / pts.length, m[1] + p[1] / pts.length, m[2] + p[2] / pts.length], [0, 0, 0]); if (dot3(nn, sub3(fc, cen)) < 0) nn = nn.map((v) => -v); return { pts, n: nn, c: fc }; };
    faces.push(orient(lo), orient(hi));
    for (let i = 0; i < n; i++){ const j = (i + 1) % n; faces.push(orient([lo[i], lo[j], hi[j], hi[i]])); }
    faces.forEach((f) => f.seen = dot3(f.n, X.V) > 1e-6);
    let html = "";
    const order = faces.map((f, i) => i).filter((i) => faces[i].seen).sort((a, b) => dot3(faces[a].c, X.V) - dot3(faces[b].c, X.V));
    for (const i of order){
      const f = faces[i], d = ptsD(f.pts.map(P2));
      let lines = "";
      if (i < 2) lines = d;
      else {
        const s = i - 2, prev = 2 + (s - 1 + n) % n, next = 2 + (s + 1) % n;
        const L = f.pts.map(P2);
        lines += ptsD([L[0], L[1]], false) + ptsD([L[2], L[3]], false);
        const sharp = (g) => !g.seen || dot3(g.n, f.n) < 0.82;
        if (sharp(faces[next])) lines += ptsD([L[1], L[2]], false);
        if (sharp(faces[prev])) lines += ptsD([L[3], L[0]], false);
      }
      html += `<path class="cf${c.cls ? " " + c.cls : ""}" data-shade="${tone(f.n)}" d="${d}"/><path class="iso-line" data-tone="${c.part === "detector" ? "hi" : "mid"}" d="${lines}"/>`;
    }
    comps.push({ part: c.part, layer: dot3(sub3(cen, ISO), X.V) < 0 ? "back" : "front", d: dot3(cen, X.V), html });
  }
  comps.sort((a, b) => a.d - b.d);
  for (const c of comps){ const k = c.part + "|" + c.layer; buckets[k] = (buckets[k] || "") + c.html; }
  for (const id of ROTOR_IDS) for (const layer of ["back", "front"]){
    const html = buckets[id + "|" + layer] || "", key = id + layer;
    if (rotorLast[key] !== html){ RG[id][layer].innerHTML = html; rotorLast[key] = html; }
  }
  // keep card anchors on the moving parts
  for (const id of ROTOR_IDS){ const a = X.anchor3[id]; X.anchorPx[id] = P2(rotW(a[0], a[2] - ZI, a[1], th)); }
}
function rotatedModels(th){
  for (const id of ROTOR_IDS){
    const base = BASE_MODELS[id];
    DATA.MODELS[id] = base.map((m) => ({ ...m, faces: m.faces.map((f) => f.map(([x, y, z]) => rotW(x, z - ZI, y, th))) }));
  }
}
const BASE_MODELS = Object.fromEntries(ROTOR_IDS.map((id) => [id, DATA.MODELS[id]]));

/* ---------- beam ---------- */
const svgEl = $(".stage svg");
const defs = mk("defs", null); svgEl.insertBefore(defs, svgEl.firstChild);
defs.innerHTML = `<linearGradient id="g-beam" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="var(--accent)" stop-opacity="1"/><stop offset=".42" stop-color="var(--accent)" stop-opacity=".9"/><stop offset=".62" stop-color="var(--accent)" stop-opacity=".28"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".22"/></linearGradient>
<radialGradient id="g-spot"><stop offset="0" stop-color="#fff6e0"/><stop offset=".35" stop-color="var(--heat)" stop-opacity=".9"/><stop offset="1" stop-color="var(--heat)" stop-opacity="0"/></radialGradient>`;
const beamG = $(".beam");
const beamPen = mk("path", beamG, { class: "pen" }), beamCore = mk("path", beamG, { class: "core", fill: "url(#g-beam)" }), beamEdge = mk("path", beamG, { class: "edge" });
const spot = mk("circle", beamG, { class: "spot", r: 6, fill: "url(#g-spot)" });
const grad = $("#g-beam");
function hull(pts){
  const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p){ while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--){ const q = p[i]; while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function drawBeam(th, on, ma, widthMM, zoomed){
  if (on < 0.02){ beamG.setAttribute("opacity", 0); return; }
  beamG.setAttribute("opacity", 1);
  const F = rotW(0, Wd.FOCUS_R, 0, th);
  const arc = (half) => { const out = []; for (let i = 0; i <= 12; i++){ const g = -Wd.FAN + 2 * Wd.FAN * i / 12; const p = Wd.FOCUS_R - Wd.SDD * Math.cos(g), q = Wd.SDD * Math.sin(g); out.push(rotW(half * Wd.SDD / Wd.FOCUS_R, p, q, th)); } return out; };
  const vis = Math.max(widthMM, zoomed ? 0 : 14);           // in the overview a narrow beam is drawn at least 14 mm wide
  const w = vis / 2, wp = (vis + 2.5 * 2.2) / 2;
  const fC = P2(F);
  const core = hull([P2([-1.5, F[1], F[2]]), P2([1.5, F[1], F[2]]), ...arc(-w).map(P2), ...arc(w).map(P2)]);
  const pen = hull([P2([-1.5, F[1], F[2]]), P2([1.5, F[1], F[2]]), ...arc(-wp).map(P2), ...arc(wp).map(P2)]);
  beamCore.setAttribute("d", ptsD(core)); beamPen.setAttribute("d", ptsD(pen));
  beamEdge.setAttribute("d", ptsD(arc(0).map(P2), false));
  const D = P2(rotW(0, Wd.FOCUS_R - Wd.SDD, 0, th));
  grad.setAttribute("x1", f1(fC[0])); grad.setAttribute("y1", f1(fC[1])); grad.setAttribute("x2", f1(D[0])); grad.setAttribute("y2", f1(D[1]));
  const k = clamp(ma / 400, 0.08, 1.2);
  beamCore.style.opacity = (on * (0.16 + 0.42 * k)).toFixed(3);
  beamPen.style.opacity = (on * (0.10 + 0.16 * k)).toFixed(3);
  spot.setAttribute("cx", f1(fC[0])); spot.setAttribute("cy", f1(fC[1])); spot.setAttribute("r", f1(4 + 5 * k)); spot.style.opacity = on.toFixed(2);
}

/* ---------- couch and patient motion ---------- */
const tableG = $('[data-move="table"]'), liftG = $('[data-move="lift"]');
const couch = { xHead: -850, zt: Wd.ZT_LOAD };
function placeCouch(){
  const t = OFF([couch.xHead, 0, couch.zt]), l = OFF([0, 0, couch.zt - Wd.ZT_SCAN]);
  tableG.setAttribute("transform", `translate(${f1(t[0])} ${f1(t[1])})`);
  liftG.setAttribute("transform", `translate(${f1(l[0])} ${f1(l[1])})`);
}

/* ---------- surface of the mannequin (patient frame: x = −u, z = h) ---------- */
function surf(u, ang, ex = 2.4){
  // point on the torso surface in the direction of angle ang (0 = straight up, increasing toward +y)
  const [a, b] = torsoAB(u);
  const dy = Math.sin(ang) / a, dz = Math.cos(ang) / b;
  const t = Math.atan2(dz, dy), c = Math.cos(t), s = Math.sin(t);
  const r = 1 / Math.pow(Math.pow(Math.abs(c), ex) + Math.pow(Math.abs(s), ex), 1 / ex);
  return [-u, a * c * r * 1.01, b + b * s * r * 1.01];
}
const faces = (ang) => 0.62 * Math.sin(ang) * X.V[1] / Math.abs(X.V[1]) + 0.38 * Math.cos(ang) > -0.05;
const helixG = $(".helix");
const helix = { paths: [], cur: null, last: null, turn: -1, d: "" };
function helixClear(){ helixG.innerHTML = ""; helix.cur = null; helix.last = null; helix.turn = -1; helix.d = ""; }
function helixAdd(u, th, width){
  // the irradiated band where the beam enters the body, drawn only on the side facing the viewer
  const turn = Math.floor(th / (2 * Math.PI));
  if (turn !== helix.turn){ if (helix.cur) helix.cur.setAttribute("d", helix.d); helix.cur = mk("path", helixG, { class: "hx" }); helix.d = ""; helix.turn = turn; }
  if (helix.last && u > 300 && u < 1060){
    const [u0, t0] = helix.last, steps = Math.max(1, Math.ceil(Math.abs(th - t0) / 0.12));
    for (let i = 0; i < steps; i++){
      const ta = t0 + (th - t0) * i / steps, tb = t0 + (th - t0) * (i + 1) / steps, ua = u0 + (u - u0) * i / steps, ub = u0 + (u - u0) * (i + 1) / steps;
      if (!faces(ta) || !faces(tb)) continue;
      const q = [surf(ua - width / 2, ta), surf(ub - width / 2, tb), surf(ub + width / 2, tb), surf(ua + width / 2, ta)].map(P2).map((p, j) => [p[0] - X.O[0], p[1] - X.O[1]]);
      helix.d += ptsD(q.map((p) => [p[0] + X.O[0], p[1] + X.O[1]]));
    }
    helix.cur.setAttribute("d", helix.d);
  }
  helix.last = [u, th];
}

/* lasers and the highlighted slice plane, in the patient frame */
const laserG = $(".lasers");
const laserRing = mk("path", laserG, { class: "laser" }), laserMid = mk("path", laserG, { class: "laser" }), laserSide = mk("path", laserG, { class: "laser" });
const planeG = mk("g", laserG, { class: "plane" });
const planeFill = mk("path", planeG, { class: "plane-fill" }), planeLine = mk("path", planeG, { class: "plane-line" });
function ringPts(u, from, to, n = 40){ const out = []; for (let i = 0; i <= n; i++){ const a = from + (to - from) * i / n; out.push(P2(surf(u, a))); } return out; }
function drawLasers(on){
  laserG.style.setProperty("--las", on.toFixed(2));
  if (on < 0.02) return;
  const u = couch.xHead; // the scan plane (x = 0) cuts the patient at u = xHead
  if (u > 290 && u < 1050){
    laserRing.setAttribute("d", ptsD(ringPts(u, -0.3, Math.PI * 0.62), false));
    const mid = [], side = [];
    for (let uu = u - 260; uu <= u + 260; uu += 20){ if (uu < 290 || uu > 1050) continue; mid.push(P2(surf(uu, 0))); side.push(P2(surf(uu, Math.PI / 2))); }
    laserMid.setAttribute("d", mid.length > 1 ? ptsD(mid, false) : ""); laserSide.setAttribute("d", side.length > 1 ? ptsD(side, false) : "");
  } else {
    // laser falls on the head or legs: a short line across
    const p0 = P2([-u, -120, 210]), p1 = P2([-u, 120, 210]);
    laserRing.setAttribute("d", u > -400 && u < 1700 ? ptsD([p0, p1], false) : ""); laserMid.setAttribute("d", ""); laserSide.setAttribute("d", "");
  }
}
const srcG = $(".laser-src");
const srcLines = [0, 1, 2].map(() => mk("path", srcG, { class: "laser-beam" }));
const srcDots = [0, 1, 2].map(() => mk("circle", srcG, { class: "laser-dot", r: 2.2 }));
function drawLaserSources(on){
  srcG.style.opacity = on.toFixed(2);
  if (on < 0.02) return;
  const u = couch.xHead, inBody = u > 290 && u < 1050;
  const [a, b] = torsoAB(clamp(u, 290, 1050));
  const em = [[0, 0, ZI + Wd.RB], [0, -Wd.RB, ZI], [0, Wd.RB, ZI]];
  const hit = inBody ? [[0, 0, couch.zt + 2 * b], [0, -a, couch.zt + b], [0, a, couch.zt + b]] : [[0, 0, couch.zt + 210], [0, -120, couch.zt + 120], [0, 120, couch.zt + 120]];
  em.forEach((e, i) => { const p = P2(e), q = P2(hit[i]); srcLines[i].setAttribute("d", ptsD([p, q], false)); srcDots[i].setAttribute("cx", f1(p[0])); srcDots[i].setAttribute("cy", f1(p[1])); });
}
function drawPlane(u, on){
  planeG.style.opacity = on.toFixed(2);
  if (on < 0.02) return;
  const ring = [];
  for (let i = 0; i < 48; i++) ring.push(P2(surf(u, i / 48 * Math.PI * 2)));
  planeFill.setAttribute("d", ptsD(ring)); planeLine.setAttribute("d", ptsD(ring));
}

/* ---------- slice stack (step 8): reconstructed images placed back in space ---------- */
const sliceG = $(".slices");
const SLN = 12;
const sliceEls = Array.from({ length: SLN }, () => { const g = mk("g", sliceG, { class: "sl" }); return { g, frame: mk("path", g, { class: "sl-frame" }), img: mk("image", g, { width: NG, height: NG, preserveAspectRatio: "none" }), edge: mk("path", g, { class: "sl-edge" }), src: "" }; });
const sliceU = (k) => PAT.SCAN.u0 + (k + 0.5) * (PAT.SCAN.u1 - PAT.SCAN.u0) / SLN;
function drawSlices(lift, spread, srcFor){
  sliceG.style.opacity = lift > 0.005 ? 1 : 0;
  if (lift < 0.005) return;
  const order = sliceEls.map((s, k) => k).sort((a, b) => sliceU(a) - sliceU(b)); // smaller u = larger x = farther away
  order.forEach((k) => sliceG.appendChild(sliceEls[k].g));
  for (let k = 0; k < SLN; k++){
    const s = sliceEls[k], u = sliceU(k);
    const x = couch.xHead - u - (k - (SLN - 1) / 2) * spread;
    const lk = clamp(lift * 1.6 - (k / (SLN - 1)) * 0.6, 0, 1), le = lk * lk * (3 - 2 * lk);
    s.g.style.opacity = Math.min(1, lk * 4).toFixed(2);
    const z = couch.zt + HC + le * 560;
    const half = NG * DX / 2;
    const o = P2([x, half, z + half]);                // image column 0 is the patient's right (+y), row 0 is anterior
    const a = [-DX * X.ey[0], -DX * X.ey[1]], c = [-DX * X.ez[0], -DX * X.ez[1]];
    s.img.setAttribute("transform", `matrix(${a[0].toFixed(4)} ${a[1].toFixed(4)} ${c[0].toFixed(4)} ${c[1].toFixed(4)} ${f1(o[0])} ${f1(o[1])})`);
    const src = srcFor(k, u);
    if (src && src !== s.src){ s.img.setAttribute("href", src); s.src = src; }
    const cr = [[x, half, z + half], [x, -half, z + half], [x, -half, z - half], [x, half, z - half]].map(P2);
    s.frame.setAttribute("d", ptsD(cr)); s.edge.setAttribute("d", ptsD(cr));
  }
}

/* ---------- camera zoom ---------- */
const cam = $(".cam");
function setCam(z, fx, fy){
  const W = DATA.W, H = DATA.H, cx = W / 2 + (fx - W / 2) * Math.min(1, (z - 1) / 0.6), cy = H / 2 + (fy - H / 2) * Math.min(1, (z - 1) / 0.6);
  cam.setAttribute("transform", z > 1.001 ? `translate(${f1(W / 2)} ${f1(H / 2)}) scale(${z.toFixed(4)}) translate(${f1(-cx)} ${f1(-cy)})` : "");
}
