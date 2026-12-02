// Created by Jamie Farshadi (jamie.farshadi@nhs.net)
/* ===== Console: the scanner's screen, one view per step (canvas) ===== */
const CON = (() => {
  const box = $(".console"), cv = $(".con-cv"), ctx = cv.getContext("2d");
  const title = $("[data-con-title]"), note = $("[data-con-note]"), tabs = $(".con-tabs");
  const C = { bg: "#0e1014", ink: "#e9e9ec", dim: "#8a8d96", faint: "#2a2d34", acc: "#a59cff", accSoft: "rgba(165,156,255,.22)", laser: "#ff4d4d", heat: "#ff9a52", good: "#7fd4a8" };
  let W = 300, H = 240, dpr = 1;
  function size(){
    const r = cv.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(120, r.width); H = Math.max(100, r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }
  new ResizeObserver(() => { size(); draw(); }).observe(cv);
  const cache = new Map();
  function imgOf(key, arr, w, h, lo, hi, alpha){
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"), im = g.createImageData(w, h);
    for (let i = 0; i < w * h; i++){ const v = clamp((arr[i] - lo) / (hi - lo) * 255, 0, 255); im.data[4*i] = im.data[4*i+1] = im.data[4*i+2] = v; im.data[4*i+3] = alpha ? (alpha[i] ? 255 : 0) : 255; }
    g.putImageData(im, 0, 0);
    if (cache.size > 80) cache.delete(cache.keys().next().value);
    cache.set(key, c); return c;
  }
  const text = (s, x, y, col = C.dim, align = "left", size = 10.5) => { ctx.fillStyle = col; ctx.font = `500 ${size}px "IBM Plex Mono", ui-monospace, monospace`; ctx.textAlign = align; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); };
  const line = (pts, col, w = 1, dash) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash(dash || []); ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.setLineDash([]); };
  const rect = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };

  /* scout geometry inside the panel */
  function scoutBox(x0, y0, maxW, maxH){
    const rows = S.scout ? S.scout.rows : 189, ar = (NG * DX) / (rows * 5);
    let h = maxH, w = h * ar; if (w > maxW){ w = maxW; h = w / ar; }
    return { x: x0, y: y0, w, h, uy: (u) => y0 + (u - PAT.SCOUT.u0) / (PAT.SCOUT.u1 - PAT.SCOUT.u0) * h };
  }
  function drawScout(b, upTo = 1e9, dim = 1){
    if (!S.scout) { text("scout…", b.x + b.w / 2, b.y + b.h / 2, C.dim, "center"); return; }
    const im = imgOf("scout" + S.scoutId, S.scout.img, NG, S.scout.rows, 0.3, 9, null);
    const rows = clamp(Math.round((upTo - PAT.SCOUT.u0) / 5), 0, S.scout.rows);
    ctx.globalAlpha = dim;
    if (rows > 0) ctx.drawImage(im, 0, 0, NG, rows, b.x, b.y, b.w, b.h * rows / S.scout.rows);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = C.faint; ctx.lineWidth = 1; ctx.strokeRect(b.x + .5, b.y + .5, b.w - 1, b.h - 1);
  }
  function silhouette(b){
    if (!S.scout) return;
    const im = imgOf("sil" + S.scoutId, S.scout.img, NG, S.scout.rows, 0.2, 2.2, null);
    ctx.globalAlpha = .32; ctx.drawImage(im, b.x, b.y, b.w, b.h); ctx.globalAlpha = 1;
  }
  function rangeBox(b, frac = 1){
    const y0 = b.uy(PAT.SCAN.u0), y1 = b.uy(PAT.SCAN.u1);
    const y = y0 + (y1 - y0) * frac;
    ctx.fillStyle = C.accSoft; ctx.fillRect(b.x, y0, b.w, y - y0);
    line([[b.x - 3, y0], [b.x + b.w + 3, y0]], C.acc, 1.5); if (frac > .98) line([[b.x - 3, y1], [b.x + b.w + 3, y1]], C.acc, 1.5);
    line([[b.x - 3, y0], [b.x - 3, y]], C.acc, 1.5);
  }

  /* views */
  const V = {};
  V.plan = (t) => {
    const b = scoutBox(16, 10, W * .42, H - 20);
    silhouette(b); rangeBox(b);
    const u = fig.xHead;
    if (u > PAT.SCOUT.u0 && u < PAT.SCOUT.u1) line([[b.x - 8, b.uy(u)], [b.x + b.w + 8, b.uy(u)]], C.laser, 1.4);
    const x = b.x + b.w + 18;
    text("Exam", x, 20, C.dim); text("Chest, abdomen", x, 36, C.ink); text("and pelvis", x, 50, C.ink);
    text("Position", x, 72, C.dim); text("Supine, head first", x, 88, C.ink); text("Arms up", x, 102, C.ink);
    text("Range", x, 124, C.dim); text("Lung apices", x, 140, C.acc); text("→ symphysis", x, 154, C.acc);
    text("Laser", x, 176, C.dim); line([[x, 192], [x + 22, 192]], C.laser, 2); text("scan plane", x + 28, 192, C.ink);
  };
  V.scout = () => {
    const b = scoutBox(W / 2 - (W * .4) / 2, 8, W * .55, H - 16);
    const bb = scoutBox(0, 8, W * .55, H - 16); bb.x = (W - bb.w) / 2;
    drawScout(bb, fig.xHead);
    const u = fig.xHead;
    if (u > PAT.SCOUT.u0 && u < PAT.SCOUT.u1){ line([[bb.x - 10, bb.uy(u)], [bb.x + bb.w + 10, bb.uy(u)]], C.acc, 1.5); text("beam", bb.x + bb.w + 14, bb.uy(u), C.acc); }
    void b;
  };
  V.ma = (t) => {
    const b = scoutBox(10, 8, W * .36, H - 16);
    drawScout(b, 1e9, .55);
    rangeBox(b, clamp(t / 2.2, 0, 1));
    // mA curve next to the scout, same vertical axis (position along the patient)
    const x0 = b.x + b.w + 14, x1 = W - 12, top = b.uy(PAT.SCAN.u0), bot = b.uy(PAT.SCAN.u1);
    const mx = 2.2 * tech.ma, X = (ma) => x0 + (x1 - x0) * clamp(ma / mx, 0, 1);
    line([[x0, top - 6], [x0, bot + 4]], C.faint); line([[X(tech.ma), top - 6], [X(tech.ma), bot + 4]], C.faint, 1, [2, 3]);
    text(tech.ma + " mA", X(tech.ma), top - 14, C.dim, "center", 9.5);
    const frac = clamp((t - 1) / 3, 0, 1), uEnd = PAT.SCAN.u0 + (PAT.SCAN.u1 - PAT.SCAN.u0) * frac;
    if (S.scout && frac > 0){
      const env = [], mean = [], lo = [];
      for (let u = PAT.SCAN.u0; u <= uEnd; u += 5){ let a = 1e9, z = 0, s = 0; for (let k = 0; k < 12; k++){ const m = maAt(u, k / 12 * Math.PI); a = Math.min(a, m); z = Math.max(z, m); s += m; } env.push([X(z), b.uy(u)]); lo.push([X(a), b.uy(u)]); mean.push([X(s / 12), b.uy(u)]); }
      if (tech.smart){ ctx.fillStyle = C.accSoft; ctx.beginPath(); env.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); for (let i = lo.length - 1; i >= 0; i--) ctx.lineTo(...lo[i]); ctx.fill(); }
      line(mean, C.acc, 2);
    }
    text("tube current", x0, bot + 14, C.dim, "left", 9.5);
    if (tech.smart){ text("shoulders", W - 12, b.uy(360), C.ink, "right", 9.5); text("lungs", W - 12, b.uy(470), C.ink, "right", 9.5); text("pelvis", W - 12, b.uy(970), C.ink, "right", 9.5); }
  };
  V.coll = (t) => {
    // side view along the patient (z-axis): focus → collimator → isocentre → detector rows. Widths exaggerated.
    const top = 14, det = top + (H - 96), iso = top + (det - top) * Wd.FOCUS_R / Wd.SDD, cx = W / 2;
    const mag = Wd.SDD / Wd.FOCUS_R, S = (W * .86) / (40 * mag + 6);   // px per mm along z
    const w = tech.coll, wp = tech.coll + 2.5;
    const fan = (wd, y) => wd / 2 * (y - top) / (iso - top) * S;
    // collimator jaws
    const jy = top + 22, jo = fan(wp, jy);
    rect(cx - jo - 34, jy - 5, 34, 10, "#5b5f6a"); rect(cx + jo, jy - 5, 34, 10, "#5b5f6a");
    text("collimator", cx + jo + 40, jy, C.dim, "left", 9.5);
    // penumbra and core beam
    ctx.fillStyle = "rgba(165,156,255,.16)"; ctx.beginPath(); ctx.moveTo(cx - 1.5, top); ctx.lineTo(cx - fan(wp, det), det); ctx.lineTo(cx + fan(wp, det), det); ctx.lineTo(cx + 1.5, top); ctx.fill();
    ctx.fillStyle = "rgba(165,156,255,.42)"; ctx.beginPath(); ctx.moveTo(cx - 1, top); ctx.lineTo(cx - fan(w, det), det); ctx.lineTo(cx + fan(w, det), det); ctx.lineTo(cx + 1, top); ctx.fill();
    ctx.fillStyle = C.heat; ctx.beginPath(); ctx.arc(cx, top, 3.2, 0, 7); ctx.fill(); text("focal spot", cx + 8, top - 2, C.dim, "left", 9.5);
    // patient at isocentre
    line([[8, iso], [W - 8, iso]], C.faint, 1, [3, 3]); text("isocentre", 10, iso - 8, C.dim, "left", 9.5);
    // detector rows: 64 rows of 0.625 mm, active rows lit
    const rowW = 0.625 * mag * S, n = 64, x0 = cx - n / 2 * rowW, act = tech.coll / 0.625;
    for (let i = 0; i < n; i++){
      const on = Math.abs(i - (n - 1) / 2) < act / 2;
      rect(x0 + i * rowW + .3, det + 4, Math.max(.6, rowW - .6), 14, on ? "#c9c4ff" : "#3a3d46");
    }
    // the part of the beam that misses the active rows
    const eA = act / 2 * rowW, eP = fan(wp, det);
    ctx.fillStyle = "rgba(255,120,90,.55)"; ctx.fillRect(cx - eP, det - 3, eP - eA, 5); ctx.fillRect(cx + eA, det - 3, eP - eA, 5);
    text(act + " rows × 0.625 mm = " + tech.coll + " mm", cx, det + 28, C.ink, "center", 10);
    // moving photons through the beam
    const N = 26;
    for (let i = 0; i < N; i++){
      const ph = ((t * 0.9 + i / N) % 1), s = ((i * 0.6180339) % 1) * 2 - 1, wide = (i % 5) === 0;
      const half = (wide ? wp : w) / 2 * (wide ? (s > 0 ? 1 : -1) * (0.88 + 0.12 * Math.abs(s)) : s);
      const y = top + (det - top) * ph, x = cx + half * (y - top) / (iso - top) * S;
      ctx.fillStyle = wide ? "rgba(255,130,100,.95)" : "#d9d5ff"; ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 7); ctx.fill();
    }
    // dose bar
    const used = 1 / (1 + 2.5 / tech.coll), by = H - 18, bw = W - 24;
    rect(12, by, bw * used, 8, "#c9c4ff"); rect(12 + bw * used, by, bw * (1 - used), 8, "rgba(255,120,90,.8)");
    text(Math.round(used * 100) + "% reaches active rows", 12, by - 9, C.ink, "left", 9.5);
    text(Math.round((1 - used) * 100) + "% penumbra", W - 12, by - 9, "#ff9a7a", "right", 9.5);
  };
  V.helix = (t) => {
    const b = scoutBox(8, 8, W * .26, H - 78);
    drawScout(b, 1e9, .7);
    const pl = plan();
    const u = fig.xHead;
    const y0 = b.uy(PAT.SCAN.u0 - pl.over / 2), yu = b.uy(clamp(u, PAT.SCOUT.u0, PAT.SCOUT.u1));
    if (fig.scanning || fig.scanMM > 0){ ctx.fillStyle = C.accSoft; ctx.fillRect(b.x, y0, b.w, Math.max(0, yu - y0)); line([[b.x - 6, yu], [b.x + b.w + 6, yu]], C.acc, 1.6); }
    // mA trace on the same vertical axis
    const x0 = b.x + b.w + 12, x1 = W - 10, mx = 2.2 * tech.ma, X = (m) => x0 + (x1 - x0) * clamp(m / mx, 0, 1);
    line([[x0, b.y], [x0, b.y + b.h]], C.faint);
    if (fig.trace.length > 1){
      // per 5 mm: the range of mA within the turn (band) and its average (line)
      const bins = new Map();
      for (const [uu, m] of fig.trace){ const key = Math.round(uu / 5); const e = bins.get(key) || [1e9, -1e9, 0, 0]; e[0] = Math.min(e[0], m); e[1] = Math.max(e[1], m); e[2] += m; e[3]++; bins.set(key, e); }
      const ks = [...bins.keys()].sort((a, b) => a - b);
      ctx.fillStyle = C.accSoft; ctx.beginPath();
      ks.forEach((key, i) => { const e = bins.get(key); const p = [X(e[1]), b.uy(key * 5)]; i ? ctx.lineTo(...p) : ctx.moveTo(...p); });
      for (let i = ks.length - 1; i >= 0; i--){ const e = bins.get(ks[i]); ctx.lineTo(X(e[0]), b.uy(ks[i] * 5)); }
      ctx.fill();
      line(ks.map((key) => { const e = bins.get(key); return [X(e[2] / e[3]), b.uy(key * 5)]; }), C.acc, 1.6);
    }
    text("mA", x0 + 2, b.y + 8, C.dim, "left", 9.5);
    // unwrapped helix: one band per turn, angle (vertical) against position along the patient (horizontal)
    const ry = H - 62, rh = 44, rx = 8, rw = W - 16;
    const feed = pl.feed, win = Math.max(6 * feed, 3 * tech.coll + 2 * feed), uc = fig.scanMM, X2 = (mm) => rx + rw * (mm - (uc - win * .6)) / win;
    ctx.save(); ctx.beginPath(); ctx.rect(rx, ry, rw, rh); ctx.clip();
    rect(rx, ry, rw, rh, "#16181d");
    const kNow = Math.floor(uc / feed);
    for (let k = kNow - 8; k <= kNow + 1; k++){
      const a = k * feed, bnd = Math.min((k + 1) * feed, uc);
      if (k * feed > uc) break;
      const frac = clamp((uc - a) / feed, 0, 1);
      ctx.fillStyle = "rgba(165,156,255,.42)"; ctx.beginPath();
      ctx.moveTo(X2(a - tech.coll / 2), ry + rh); ctx.lineTo(X2(a + feed * frac - tech.coll / 2), ry + rh - rh * frac); ctx.lineTo(X2(a + feed * frac + tech.coll / 2), ry + rh - rh * frac); ctx.lineTo(X2(a + tech.coll / 2), ry + rh); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "rgba(225,222,255,.85)"; ctx.lineWidth = 1; ctx.stroke();
      void bnd;
    }
    ctx.restore();
    ctx.strokeStyle = C.faint; ctx.strokeRect(rx + .5, ry + .5, rw - 1, rh - 1);
    const lab = tech.pitch > 1.02 ? "pitch " + tech.pitch.toFixed(2) + ": gaps between turns" : tech.pitch < 0.98 ? "pitch " + tech.pitch.toFixed(2) + ": turns overlap" : "pitch 1: turns just touch";
    text(lab, rx, ry - 8, C.ink, "left", 9.5); text("360°", W - 10, ry - 8, C.dim, "right", 9);
  };
  V.sino = (t) => {
    if (!S.feat){ text("reconstructing…", W / 2, H / 2, C.dim, "center"); return; }
    const ang = fig.replayAngle % (2 * Math.PI), half = ang >= Math.PI, v = Math.floor((ang % Math.PI) / Math.PI * NV);
    // profile for this view
    const py = 10, ph = H * .3, px = 10, pw = W - 20;
    rect(px, py, pw, ph, "#16181d");
    const row = (vv, flip) => Array.from({ length: NB }, (_, b) => S.feat.meas[vv * NB + (flip ? NB - 1 - b : b)]);
    const prof = row(v, half);
    line(prof.map((p, b) => [px + pw * b / (NB - 1), py + ph - 4 - (ph - 10) * clamp(p / 9, 0, 1)]), C.acc, 1.6);
    text("attenuation profile · " + Math.round(ang * 180 / Math.PI) + "°", px + 4, py + 9, C.ink, "left", 9.5);
    // sinogram so far (360°: second half mirrored)
    const sy = py + ph + 10, sh = H - sy - 18;
    const im = imgOf("sino" + S.featId, S.feat.meas, NB, NV, 0, 9, null);
    const done = ang / (2 * Math.PI);
    ctx.save(); ctx.beginPath(); ctx.rect(px, sy, pw, sh * done); ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(im, px, sy, pw, sh / 2);
    ctx.save(); ctx.translate(px + pw, sy + sh / 2); ctx.scale(-1, 1); ctx.drawImage(im, 0, 0, pw, sh / 2); ctx.restore();
    ctx.restore();
    ctx.strokeStyle = C.faint; ctx.strokeRect(px + .5, sy + .5, pw - 1, sh - 1);
    line([[px - 4, sy + sh * done], [px + pw + 4, sy + sh * done]], C.acc, 1.4);
    text("sinogram: detector →, angle ↓", px, H - 7, C.dim, "left", 9.5);
  };
  V.fbp = (t, dur) => {
    if (!S.feat){ text("reconstructing…", W / 2, H / 2, C.dim, "center"); return; }
    const sz = Math.min(H - 34, W * .62), x = W - sz - 10, y = 18;
    const sw = W - sz - 30, sh = sz;
    const imS = imgOf("sino" + S.featId, S.feat.meas, NB, NV, 0, 9, null);
    ctx.drawImage(imS, 10, y, sw, sh);
    const phaseA = t < dur * .42;
    const prog = phaseA ? clamp(t / (dur * .38), 0, 1) : clamp((t - dur * .42) / (dur * .45), 0, 1);
    const want = Math.round(prog * NV);
    fbpStep(phaseA ? "plain" : "filt", want);
    line([[8, y + sh * prog], [12 + sw, y + sh * prog]], C.acc, 1.4);
    const im = fbpImage(phaseA ? "plain" : "filt");
    if (im) ctx.drawImage(im, x, y, sz, sz);
    ctx.strokeStyle = C.faint; ctx.strokeRect(x + .5, y + .5, sz - 1, sz - 1);
    // direction of the current smear
    if (prog < 1){ const a = (want / NV) * Math.PI; const cx = x + sz / 2, cy = y + sz / 2, L = sz * .48; line([[cx - Math.sin(a) * L, cy - Math.cos(a) * L], [cx + Math.sin(a) * L, cy + Math.cos(a) * L]], C.acc, 1, [3, 3]); }
    text(phaseA ? "plain back-projection" : "filtered back-projection", x + sz / 2, y - 8, phaseA ? C.heat : C.good, "center", 10);
    text(want + " / " + NV + " angles", 10, H - 8, C.dim, "left", 9.5);
  };
  V.vol = (t) => {
    const mode = S.volTab;
    const n = VOL.n, sz = H - 22;
    const ready = VOL.count;
    let im = null, w = NG, h = NG, label = "";
    if (mode === "axial"){
      const k = clamp(Math.round((Math.sin(t * .45 - 1.2) * .5 + .5) * (n - 1)), 0, n - 1);
      const s = VOL.slices[k];
      if (s) im = imgOf("vol" + VOL.id + "a" + k, s, NG, NG, -160, 240, null);
      label = "axial · " + Math.round(PAT.SCAN.u0 + k * 5 - PAT.SCAN.u0) + " mm from the apices";
      fig.volU = PAT.SCAN.u0 + k * 5;
    } else {
      const key = "vol" + VOL.id + mode + ready;
      im = cache.get(key);
      if (!im && ready){ const r = VOL.reformat(mode); im = imgOf(key, r.arr, r.w, r.h, r.lo, r.hi, null); }
      w = NG; h = n * 5 / DX;
      label = { coronal: "coronal reformat", sagittal: "sagittal reformat", mip: "maximum-intensity projection" }[mode];
    }
    const ar = w / h; let dh = sz, dw = dh * ar; if (dw > W - 20){ dw = W - 20; dh = dw / ar; }
    const x = (W - dw) / 2, y = 4;
    rect(x, y, dw, dh, "#000");
    if (im) ctx.drawImage(im, x, y, dw, dh);
    if (ready < n) text("reconstructing " + ready + " / " + n, x + dw / 2, y + dh / 2, C.ink, "center");
    text(label, W / 2, H - 8, C.dim, "center", 9.5);
  };
  V.art = (t) => {
    const m = S.artTab, im = S.art && S.art[m] ? imgOf("art" + S.artId + m, S.art[m], NG, NG, -160, 240, null) : null;
    const sz = H - 22, x = (W - sz) / 2;
    rect(x, 4, sz, sz, "#000");
    if (im) ctx.drawImage(im, x, 4, sz, sz); else text("reconstructing…", W / 2, H / 2, C.dim, "center");
    text({ metal: "hip implant", motion: "breathing during the turn", ring: "one faulty detector", bh: "beam hardening" }[m], W / 2, H - 8, C.dim, "center", 9.5);
  };

  const VIEWS = ["plan", "scout", "ma", "coll", "helix", "sino", "fbp", "vol", "art"];
  const TITLES = ["Patient set-up", "Scout (topogram)", "Range and smart mA", "Collimation and rows", "Helical acquisition", "Sinogram", "Reconstruction", "3D volume", "Artefacts"];
  let view = 0, tview = 0, dur = 10;
  const NOTES = [
    "Red line: where the positioning laser falls on the patient now.",
    "Thicker or denser parts attenuate more and look brighter.",
    "Purple band: how mA swings within each turn (higher from the side than front-to-back).",
    "Detector rows: lit = in use. Red: beam that misses the rows but still doses the patient.",
    "Bottom strip: the helix unrolled. Each band is one turn of the beam on the patient.",
    "Each row of the sinogram is one profile. Bone and contrast trace bright sine waves.",
    "First without the filter (blurred), then with it (sharp). Same data, same angles.",
    "Every pixel is a 5 mm voxel. The same volume, cut and projected different ways.",
    "Choose an artefact. Each is made by changing what the detectors measure, then reconstructing.",
  ];
  function show(i, d){
    view = i; tview = 0; dur = d;
    title.textContent = TITLES[i];
    note.textContent = NOTES[i];
    tabs.hidden = !(i === 7 || i === 8);
    tabs.innerHTML = i === 7 ? ["axial", "coronal", "sagittal", "mip"].map((m) => `<button type="button" data-vt="${m}" aria-pressed="${S.volTab === m}">${m === "mip" ? "MIP" : m[0].toUpperCase() + m.slice(1)}</button>`).join("")
      : i === 8 ? [["metal", "Metal"], ["motion", "Motion"], ["ring", "Ring"], ["bh", "Beam hardening"]].map(([m, l]) => `<button type="button" data-at="${m}" aria-pressed="${S.artTab === m}">${l}</button>`).join("") : "";
    $$("[data-vt]", tabs).forEach((b) => b.addEventListener("click", () => { S.volTab = b.dataset.vt; S.userTab = true; show(view, dur); draw(); }));
    $$("[data-at]", tabs).forEach((b) => b.addEventListener("click", () => { S.artTab = b.dataset.at; S.userTab = true; show(view, dur); draw(); if (window.sim) sim.refresh(); }));
    if (i === 8) note.textContent = ART_NOTES[S.artTab];
    draw();
  }
  function tick(dt){ tview += dt; draw(); }
  function draw(){
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    V[VIEWS[view]](tview, dur);
  }
  return { show, tick, draw, box, cache, get view(){ return view; }, get t(){ return tview; } };
})();
const ART_NOTES = {
  metal: "Metal stops almost every photon (photon starvation), so those rays are wrong and FBP smears the error into bright and dark streaks.",
  motion: "The anatomy moved during the turn, so early and late projections disagree: blurred edges, double contours and streaks.",
  ring: "One detector channel reads slightly wrong at every angle. As the drum turns it traces a circle, so the error becomes a ring.",
  bh: "Low-energy photons are absorbed first, so the beam leaving dense bone is 'harder'. Reconstruction assumes one energy, leaving dark bands between bones.",
};
