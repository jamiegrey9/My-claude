// Created by Jamie Farshadi (jamie.farshadi@nhs.net)
/* ===== Main: worker data, controls, dose, the step timeline and the engine ===== */
const S = { scout: null, scoutId: 0, feat: null, featId: 0, art: null, artId: 0, volTab: "axial", artTab: "metal", userTab: false };
const FEAT_U = 690;                                   // featured slice: upper abdomen (liver, kidneys, spine)
const ART_LIST = [["metal", 985], ["motion", 590], ["ring", 690], ["bh", 985]];
const VOL = { n: Math.floor((PAT.SCAN.u1 - PAT.SCAN.u0) / 5) + 1, slices: [], count: 0, id: 0,
  reformat(mode){
    const n = this.n, out = new Float32Array(NG * n);
    const j0 = Math.round((NG - 1) / 2 - (70 - HC) / DX), i0 = Math.round((NG - 1) / 2);
    for (let k = 0; k < n; k++){
      const s = this.slices[k];
      for (let i = 0; i < NG; i++){
        let v = -1000;
        if (s){
          if (mode === "coronal") v = s[j0 * NG + i];
          else if (mode === "sagittal") v = s[i * NG + i0];
          else { v = -1000; for (let j = 0; j < NG; j++) v = Math.max(v, s[j * NG + i]); }
        }
        out[k * NG + i] = v;
      }
    }
    return mode === "mip" ? { arr: out, w: NG, h: n, lo: -60, hi: 760 } : { arr: out, w: NG, h: n, lo: -160, hi: 240 };
  } };
const TRUTH = { imgs: null, urls: new Map(), id: 0,
  src(u){
    if (!this.imgs || u < PAT.SCOUT.u0 - 5 || u > PAT.SCOUT.u1 + 5) return "";
    const k = clamp(Math.round((u - PAT.SCOUT.u0) / 10), 0, this.imgs.length - 1), key = this.id + ":" + k;
    if (!this.urls.has(key)) this.urls.set(key, dataURL(this.imgs[k], true));
    return this.urls.get(key);
  } };
function dataURL(bytes, packed, lo = -160, hi = 240, alphaFrom, noTable){
  const c = document.createElement("canvas"); c.width = NG; c.height = NG;
  const g = c.getContext("2d"), im = g.createImageData(NG, NG);
  for (let i = 0; i < NG * NG; i++){
    let v, a;
    if (packed){ v = bytes[2*i]; a = bytes[2*i + 1]; }
    else { v = clamp((bytes[i] - lo) / (hi - lo) * 255, 0, 255); a = alphaFrom ? (alphaFrom[i] > -880 ? 255 : 0) : 255; }
    if (noTable && HC + ((NG - 1) / 2 - Math.floor(i / NG)) * DX < 2) a = 0;
    im.data[4*i] = im.data[4*i+1] = im.data[4*i+2] = v; im.data[4*i+3] = a;
  }
  g.putImageData(im, 0, 0);
  return c.toDataURL();
}

/* ---------- worker ---------- */
let worker = null;
try { worker = new Worker(URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" }))); } catch (e) { worker = null; }
const post = (m) => { if (worker) worker.postMessage({ ...m, tech: { ...tech } }); else localJob(m); };
function onWorker(m){
  if (m.type === "scout"){
    SCOUT = { img: m.img, mask: m.mask, rows: m.rows, u0: PAT.SCOUT.u0, u1: PAT.SCOUT.u1, pAP: m.pAP, pLAT: m.pLAT };
    ATCM.pRef = m.pRef; ATCM.meanFactor = m.meanFactor;
    S.scout = SCOUT; S.scoutId++;
    TRUTH.imgs = m.truth; TRUTH.id++; TRUTH.urls.clear();
    afterScout();
    updateDose(); if (window.sim) sim.refresh();
  } else if (m.type === "featured"){ S.feat = m; S.featId++; fbpReset(); if (window.sim) sim.refresh(); }
  else if (m.type === "art"){ S.art = m.out; S.artId++; }
  else if (m.type === "slice"){ if (m.id !== VOL.id) return; if (!VOL.slices[m.k]) VOL.count++; VOL.slices[m.k] = m.hu; sliceURL.delete(m.k); }
}
let gotScout = false;
function dropWorker(){ if (!worker) return; try { worker.terminate(); } catch (e) {} worker = null; if (!gotScout) post({ type: "scout" }); else afterScout(); }
if (worker){
  worker.onmessage = (e) => { if (e.data.type === "scout") gotScout = true; onWorker(e.data); };
  worker.onerror = () => dropWorker();
  setTimeout(() => { if (!gotScout) dropWorker(); }, 6000);   // a host that blocks workers: do the work here instead
}
function localJob(m){
  // fallback without workers: same work on the main thread, in small pieces
  setTimeout(() => {
    if (m.type === "scout"){ gotScout = true; makeScout(); const truth = []; for (let u = PAT.SCOUT.u0; u <= PAT.SCOUT.u1; u += 10){ const hu = raster(u, "none").hu, b = new Uint8ClampedArray(hu.length * 2); for (let i = 0; i < hu.length; i++){ b[2*i] = clamp((hu[i] + 160) / 400 * 255, 0, 255); b[2*i+1] = hu[i] < -880 || HC + ((NG - 1) / 2 - Math.floor(i / NG)) * DX < 2 ? 0 : 255; } truth.push(b); } onWorker({ type: "scout", img: SCOUT.img, mask: SCOUT.mask, rows: SCOUT.rows, pAP: SCOUT.pAP, pLAT: SCOUT.pLAT, pRef: ATCM.pRef, meanFactor: ATCM.meanFactor, truth }); }
    else if (m.type === "featured"){ const r = reconSlice(m.u); onWorker({ type: "featured", u: m.u, meas: r.meas, q: r.q, hu: r.hu, truth: r.truth, muw: r.muw }); }
    else if (m.type === "art"){ const out = {}; for (const [mode, u] of m.list) out[mode] = reconSlice(u, mode).hu; onWorker({ type: "art", out }); }
    else if (m.type === "volume"){ let k = 0; const us = []; for (let u = PAT.SCAN.u0; u <= PAT.SCAN.u1; u += 5) us.push(u); const id = m.id; const nx = () => { if (id !== VOL.id) return; onWorker({ type: "slice", id, k, hu: reconSlice(us[k]).hu }); k++; if (k < us.length) setTimeout(nx, 30); }; nx(); }
  }, 50);
}
function afterScout(){ post({ type: "featured", u: FEAT_U }); post({ type: "art", list: ART_LIST }); startVolume(); }
function startVolume(){ VOL.id++; VOL.slices = []; VOL.count = 0; sliceURL.clear(); post({ type: "volume", id: VOL.id }); }
let lastKV = tech.kv, recalcT = 0;
function recalc(){
  clearTimeout(recalcT);
  recalcT = setTimeout(() => { if (tech.kv !== lastKV || !S.scout){ lastKV = tech.kv; post({ type: "scout" }); } else afterScout(); }, 280);
}

/* ---------- filtered / plain back-projection, built up angle by angle ---------- */
const FBP = { plain: null, filt: null, done: { plain: 0, filt: 0 }, cv: {}, drawn: {} };
function fbpReset(){ FBP.plain = new Float32Array(NG * NG); FBP.filt = new Float32Array(NG * NG); FBP.done = { plain: 0, filt: 0 }; FBP.drawn = {}; }
function fbpStep(kind, want){
  if (!S.feat) return;
  if (want < FBP.done[kind]){ FBP[kind] = new Float32Array(NG * NG); FBP.done[kind] = 0; }
  const src = kind === "plain" ? S.feat.meas : S.feat.q;
  backproject(src, FBP[kind], FBP.done[kind], want, kind === "plain" ? 1 : Math.PI / NV);
  FBP.done[kind] = want;
}
function fbpImage(kind){
  const n = FBP.done[kind]; if (!n) return null;
  if (FBP.drawn[kind] === n && FBP.cv[kind]) return FBP.cv[kind];
  const c = FBP.cv[kind] || (FBP.cv[kind] = document.createElement("canvas")); c.width = c.height = NG;
  const g = c.getContext("2d"), im = g.createImageData(NG, NG), a = FBP[kind];
  let lo, hi, f = (v) => v;
  if (kind === "plain"){ lo = 1e9; hi = -1e9; for (const v of a){ lo = Math.min(lo, v); hi = Math.max(hi, v); } }
  else { const k = NV / n; f = (v) => 1000 * (v * k - S.feat.muw) / S.feat.muw; lo = -160; hi = 240; }
  for (let i = 0; i < NG * NG; i++){ const v = clamp((f(a[i]) - lo) / (hi - lo || 1) * 255, 0, 255); im.data[4*i] = im.data[4*i+1] = im.data[4*i+2] = v; im.data[4*i+3] = 255; }
  g.putImageData(im, 0, 0); FBP.drawn[kind] = n;
  return c;
}

/* ---------- controls and dose ---------- */
const sliceURL = new Map();
function setSeg(name, val){ $$(`[data-${name}]`).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset[name] === String(val)))); }
function bindControls(){
  $$("[data-kv]").forEach((b) => b.addEventListener("click", () => { tech.kv = +b.dataset.kv; setSeg("kv", tech.kv); changed(true); }));
  $$("[data-rot]").forEach((b) => b.addEventListener("click", () => { tech.rot = +b.dataset.rot; setSeg("rot", tech.rot); changed(true); }));
  $$("[data-coll]").forEach((b) => b.addEventListener("click", () => { tech.coll = +b.dataset.coll; setSeg("coll", tech.coll); changed(false); }));
  $$("[data-smart]").forEach((b) => b.addEventListener("click", () => { tech.smart = b.dataset.smart === "on"; setSeg("smart", b.dataset.smart); changed(true); }));
  const pitch = $("#pitch"), ma = $("#ma");
  pitch.addEventListener("input", () => { tech.pitch = +pitch.value; $('[data-out="pitch"]').textContent = tech.pitch.toFixed(2); changed(true); });
  ma.addEventListener("input", () => { tech.ma = +ma.value; $('[data-out="ma"]').textContent = tech.ma + " mA"; changed(true); });
}
function changed(recon){
  updateDose();
  if (recon) recalc();
  CON.cache.clear();
  if (window.sim){ sim.refresh(); }
  CON.draw();
}
function updateDose(){
  const p = plan();
  const bar = (sel, v, max) => { const el = $(sel); if (el) el.style.width = (clamp(v / max, 0, 1) * 100).toFixed(1) + "%"; };
  $('[data-dose="ctdi"]').textContent = p.ctdivol.toFixed(1) + " mGy";
  $('[data-dose="dlp"]').textContent = Math.round(p.dlp) + " mGy·cm";
  $('[data-dose="time"]').textContent = p.time.toFixed(1) + " s";
  bar('[data-bar="ctdi"]', p.ctdivol, 25); bar('[data-bar="dlp"]', p.dlp, 1600); bar('[data-bar="time"]', p.time, 40);
  // where the dose goes: inside the planned range and the rows, penumbra, over-ranging
  const total = p.travel * p.ob, used = p.L, pen = p.travel * (p.ob - 1), over = p.over;
  const seg = (sel, v) => { const el = $(sel); if (el) el.style.flexGrow = (v / total).toFixed(4); };
  seg('[data-seg="used"]', used); seg('[data-seg="pen"]', pen); seg('[data-seg="over"]', over);
  $('[data-dose="split"]').textContent = Math.round(used / total * 100) + "% builds the image · " + Math.round(pen / total * 100) + "% penumbra · " + Math.round(over / total * 100) + "% over-range";
  $('[data-dose="note"]').textContent = tech.smart ? "Smart mA saves about " + Math.round((1 - ATCM.meanFactor) * 100) + "% compared with a fixed " + tech.ma + " mA." : "Fixed " + tech.ma + " mA all the way along.";
}

/* ---------- timeline ---------- */
const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
const X_OUT = -850;
const fig = { get xHead(){ return couch.xHead; }, scanning: false, scanMM: 0, trace: [], replayAngle: 0, volU: 0, theta: 0, omega: 0, beam: 0, laser: 0, plane: 0, lift: 0, spread: 0 };
let cur = 0, prev = -1, stepT = 0, scanStartX = 0;
const scanTiming = () => { const p = plan(); const D = clamp(p.nRot / 2.6, 6, 22); return { p, D, omega: 2 * Math.PI * p.nRot / D }; };
const STEP_DUR = (i) => [9, 9.5, 8.5, 10, scanTiming().D + 2.4, 10, 13, 14, 15][i];
const startX = () => PAT.SCAN.u0 - plan().over / 2;
function fillHelix(){
  helixClear(); fig.trace = [];
  const p = plan(); const steps = Math.ceil(p.nRot * 28);
  for (let i = 0; i <= steps; i++){ const mm = p.travel * i / steps, th = 2 * Math.PI * mm / p.feed; helixAdd(startX() + mm, th, tech.coll); if (i % 3 === 0) fig.trace.push([startX() + mm, maAt(startX() + mm, th)]); }
  fig.scanMM = p.travel;
}
function enterStep(i, from){
  stepT = 0;
  const seq = from === i - 1;
  if (i === 0){ couch.xHead = X_OUT; couch.zt = Wd.ZT_LOAD; helixClear(); fig.trace = []; fig.scanMM = 0; fig.theta = 0; fig.omega = 0; }
  if (i === 1){ couch.xHead = 330; couch.zt = Wd.ZT_SCAN; fig.omega = 0; fig.theta = 0; helixClear(); fig.trace = []; fig.scanMM = 0; }
  if (i === 2 && !seq){ couch.xHead = PAT.SCOUT.u1; couch.zt = Wd.ZT_SCAN; fig.theta = 0; fig.omega = 0; helixClear(); fig.trace = []; fig.scanMM = 0; }
  if (i === 3 || (i === 4 && !seq)){ scanStartX = startX(); couch.xHead = scanStartX; couch.zt = Wd.ZT_SCAN; fig.scanMM = 0; helixClear(); fig.trace = []; if (!seq) fig.omega = scanTiming().omega; }
  if (i === 4 && seq) scanStartX = startX();
  if (i >= 5 && from < 4){ couch.zt = Wd.ZT_SCAN; fillHelix(); couch.xHead = i === 5 ? startX() + plan().travel : X_OUT; fig.omega = i === 5 ? scanTiming().omega * .4 : 0; }
  if (i >= 6 && from !== i - 1){ couch.xHead = X_OUT; couch.zt = Wd.ZT_SCAN; if (from < 4) fillHelix(); }
  if (i >= 5) fig.scanning = false;
  CON.show(i, STEP_DUR(i));
}
function frame(dt, api){
  stepT += dt;
  const t = stepT, i = api.step, sp = scanTiming();
  let beamT = 0, ma = tech.ma, laser = 0, plane = 0, lift = 0, spread = 0, omegaT = fig.omega;
  if (i === 0){
    couch.zt = lerp(Wd.ZT_LOAD, Wd.ZT_SCAN, ease(clamp((t - .4) / 2.2, 0, 1)));
    couch.xHead = lerp(X_OUT, 330, ease(clamp((t - 2.8) / 4.2, 0, 1)));
    laser = 1; omegaT = 0; fig.theta = 0;
  } else if (i === 1){
    couch.xHead = t < .8 ? lerp(330, PAT.SCOUT.u0, ease(t / .8)) : lerp(PAT.SCOUT.u0, PAT.SCOUT.u1, clamp((t - .8) / 7, 0, 1));
    beamT = t > .6 && t < 8 ? 1 : 0; ma = 60; omegaT = 0; fig.theta = 0;
  } else if (i === 2){
    couch.xHead = lerp(PAT.SCOUT.u1, startX(), ease(clamp((t - .5) / 3, 0, 1)));
    omegaT = sp.omega * .5 * clamp((t - 3) / 3, 0, 1);
  } else if (i === 3 || i === 4){
    const slow = i === 3 ? 2 * Math.PI / 2.8 : sp.omega;
    omegaT = slow;
    const mmPerRad = sp.p.feed / (2 * Math.PI);
    if (fig.scanMM < sp.p.travel){
      fig.scanning = true; beamT = 1;
      fig.scanMM = Math.min(sp.p.travel, fig.scanMM + fig.omega * dt * mmPerRad);
    } else { fig.scanning = false; beamT = 0; }
    couch.xHead = scanStartX + fig.scanMM;
    ma = maAt(couch.xHead, fig.theta);
    if (beamT){ helixAdd(couch.xHead, fig.theta, tech.coll); if (!fig.trace.length || Math.abs(fig.trace[fig.trace.length - 1][0] - couch.xHead) > 1.2) fig.trace.push([couch.xHead, ma]); }
  } else if (i === 5 || i === 6){
    if (t > .4) couch.xHead += (X_OUT - couch.xHead) * (1 - Math.exp(-dt / .9));
    omegaT = 0;
    plane = ease(clamp((t - (i === 5 ? 3 : 0)) / 1, 0, 1));
    fig.replayAngle = i === 5 ? clamp((t - 1.5) / 7.5, 0, 1) * 2 * Math.PI : 0;
  } else {
    omegaT = 0;
    couch.xHead += (X_OUT - couch.xHead) * (1 - Math.exp(-dt / .5));
    lift = i === 7 ? ease(clamp((t - .6) / 3.4, 0, 1)) : 1;
    spread = i === 7 ? 34 * ease(clamp((t - 3.6) / 2.5, 0, 1)) : 34;
  }
  // smooth the mechanical things
  fig.omega += (omegaT - fig.omega) * (1 - Math.exp(-dt / (omegaT > fig.omega ? 1.1 : 1.6)));
  fig.theta += fig.omega * dt;
  fig.beam += (beamT - fig.beam) * (1 - Math.exp(-dt / .12));
  fig.laser += (laser - fig.laser) * (1 - Math.exp(-dt / .3));
  fig.plane += (plane - fig.plane) * (1 - Math.exp(-dt / .3));
  fig.lift = lift; fig.spread = spread;
  if (i < 7) fig.lift += 0;
  placeCouch();
  renderRotor(fig.theta);
  drawBeam(fig.theta, fig.beam, ma, tech.coll, i === 3);
  drawLasers(fig.laser);
  drawLaserSources(fig.laser);
  drawPlane(FEAT_U, fig.plane);
  helixG.style.opacity = i >= 5 ? Math.max(0, 1 - (i === 5 ? t / 3 : 1)).toFixed(2) : 1;
  drawSlices(i >= 7 ? fig.lift : 0, fig.spread, sliceSrc);
  api.stage.toggleAttribute("data-slices", i >= 7 && fig.lift > .05);
  const insetTh = i === 5 ? fig.replayAngle : fig.theta;
  const insetU = i >= 5 ? FEAT_U : couch.xHead;
  INSET.draw(insetTh, i === 5 ? (fig.replayAngle > 0 && fig.replayAngle < 2 * Math.PI ? .7 : 0) : fig.beam, ma, fig.laser, insetU, i >= 5 ? Wd.ZT_SCAN : couch.zt,
    i === 5 ? "replaying the turn for this slice" : i === 1 ? "tube parked at the top" : "end-on, from the feet");
  CON.tick(dt);
}
function sliceSrc(k, u){
  const kk = clamp(Math.round((u - PAT.SCAN.u0) / 5), 0, VOL.n - 1);
  if (VOL.slices[kk]){ if (!sliceURL.has(k)) sliceURL.set(k, dataURL(VOL.slices[kk], false, -160, 240, VOL.slices[kk], true)); return sliceURL.get(k); }
  return TRUTH.src(u);
}

/* ---------- captions with live numbers ---------- */
function caption(i){
  const base = DATA.STEPS[i].body, p = plan();
  if (i === 1) return base + " Here the couch moves the patient about 94 cm in roughly 7 seconds.";
  if (i === 2) return base + (tech.smart ? ` With smart mA on, the current averages about ${Math.round(p.meanMA)} mA, ${Math.round((1 - ATCM.meanFactor) * 100)}% less than a fixed ${tech.ma} mA.` : ` Smart mA is off, so the tube current stays at ${tech.ma} mA everywhere.`);
  if (i === 3) return base + ` Here: ${p.rows} rows × 0.625 mm = ${tech.coll} mm. The penumbra adds about 2.5 mm, so about ${Math.round((1 - 1 / p.ob) * 100)}% of the beam misses the rows.`;
  if (i === 4) return base + ` Pitch ${tech.pitch.toFixed(2)}: the couch moves ${p.feed.toFixed(0)} mm per turn (${p.speed.toFixed(0)} mm/s), so the scan takes about ${p.time.toFixed(1)} s, ${Math.round(p.nRot)} turns of ${tech.rot} s. Motion shown ${p.time > scanTiming().D ? "speeded up" : "slowed down"}.`;
  if (i === 5) return base + " Shown for one 5 mm slice through the liver, kidneys and spine.";
  if (i === 6){ const n = S.feat ? noiseOf(S.feat.hu) : null; return base + (n ? ` Noise in the liver: about ${n} HU with these settings (more mA·s, higher kV or lower pitch → less noise).` : ""); }
  if (i === 7) return base + ` Dose for this scan: CTDIvol ≈ ${p.ctdivol.toFixed(1)} mGy, DLP ≈ ${Math.round(p.dlp)} mGy·cm, effective dose ≈ ${p.E.toFixed(1)} mSv.`;
  if (i === 8) return "Anything that breaks the assumptions of reconstruction shows up as an artefact. " + ART_NOTES[S.artTab];
  return base;
}
function noiseOf(hu){
  // standard deviation in a liver region of the featured slice
  let s = 0, s2 = 0, n = 0;
  for (let j = 40; j < 50; j++) for (let i = 28; i < 36; i++){ const v = hu[j * NG + i]; s += v; s2 += v * v; n++; }
  const sd = Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2));
  return Math.round(sd);
}

/* ---------- engine ---------- */
bindControls();
updateDose();
post({ type: "scout" });
// rotor parts: give the 3D inspector the model at the drum's current angle before a pull
document.addEventListener("pointerdown", () => rotatedModels(fig.theta), true);
document.addEventListener("click", () => rotatedModels(fig.theta), true);
document.addEventListener("keydown", () => rotatedModels(fig.theta), true);
const camFocus = { iso: P2([0, 0, ZI + 80]), pat: P2([X_OUT - 680, 0, Wd.ZT_SCAN + 320]) };
const sim = window.sim = SimEngine({
  data: DATA,
  channels: { z: 1, fx: DATA.W / 2, fy: DATA.H / 2 },
  targets: [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => i === 3 ? { z: 1.75, fx: camFocus.iso[0], fy: camFocus.iso[1] } : i >= 7 ? { z: 1.28, fx: camFocus.pat[0], fy: camFocus.pat[1] } : { z: 1, fx: DATA.W / 2, fy: DATA.H / 2 }),
  taus: { z: .6, fx: .6, fy: .6 },
  stepSeconds: (i) => STEP_DUR(i),
  holdLast: 3,
  caption,
  onStep: (i, api) => { const from = prev; prev = i; cur = i; api.stage.dataset.st = i; S.userTab = false; if (i === 7) S.volTab = "axial"; if (i === 8) S.artTab = "metal"; enterStep(i, from); },
  onFrame: (dt, calm, api) => {
    // auto-cycle the 3D and artefact tabs while playing
    if (api.playing && !S.userTab){
      if (api.step === 7){ const tab = ["axial", "coronal", "sagittal", "mip"][clamp(Math.floor((stepT - 1) / 3.2), 0, 3)]; if (tab !== S.volTab){ S.volTab = tab; CON.show(7, STEP_DUR(7)); CON.tick(0); } }
      if (api.step === 8){ const tab = ["metal", "motion", "ring", "bh"][clamp(Math.floor(stepT / 3.6), 0, 3)]; if (tab !== S.artTab){ S.artTab = tab; const tv = CON.t; CON.show(8, STEP_DUR(8)); api.refresh(); void tv; } }
    }
    setCam(api.cur.z, api.cur.fx, api.cur.fy);
    frame(calm ? 0 : dt, api);
  },
  readout: (api) => `${tech.kv} kV · ${tech.rot} s · ${tech.coll} mm · pitch ${tech.pitch.toFixed(2)} · ${tech.ma} mA${tech.smart ? " smart" : ""}`,
  busy: () => true,
  offset: (id) => id === "patient" || id === "couch-top" ? [couch.xHead, 0, couch.zt] : id === "couch-lift" ? [0, 0, couch.zt - Wd.ZT_SCAN] : null,
});
