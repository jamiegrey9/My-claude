// Created by Jamie Farshadi (jamie.farshadi@nhs.net)
/* ===== Reconstruction worker: scout, featured slice, artefact slices and the whole volume =====
   Runs model.js off the main thread so the animation never stutters. */
let job = 0;
const SL = () => { const out = []; for (let u = PAT.SCAN.u0; u <= PAT.SCAN.u1; u += 5) out.push(u); return out; };
function truthBytes(hu){
  const n = hu.length, out = new Uint8ClampedArray(n * 2);
  for (let i = 0; i < n; i++){ const v = hu[i]; out[2*i] = clamp((v - (40 - 200)) / 400 * 255, 0, 255); out[2*i + 1] = v < -880 || HC + ((NG - 1) / 2 - Math.floor(i / NG)) * DX < 2 ? 0 : 255; }
  return out;
}
function scoutJob(){
  makeScout();
  const truth = [];
  for (let u = PAT.SCOUT.u0; u <= PAT.SCOUT.u1; u += 10) truth.push(truthBytes(raster(u, "none").hu));
  postMessage({ type: "scout", img: SCOUT.img, mask: SCOUT.mask, rows: SCOUT.rows, pAP: SCOUT.pAP, pLAT: SCOUT.pLAT, pRef: ATCM.pRef, meanFactor: ATCM.meanFactor, truth });
}
onmessage = (e) => {
  const m = e.data;
  Object.assign(tech, m.tech);
  if (m.type === "scout"){ scoutJob(); return; }
  if (!SCOUT) makeScout();
  if (m.type === "featured"){
    const r = reconSlice(m.u);
    postMessage({ type: "featured", u: m.u, meas: r.meas, q: r.q, hu: r.hu, truth: r.truth, muw: r.muw });
    return;
  }
  if (m.type === "art"){
    const out = {};
    for (const [mode, u] of m.list) out[mode] = reconSlice(u, mode).hu;
    postMessage({ type: "art", out });
    return;
  }
  if (m.type === "volume"){
    const id = ++job, us = SL();
    let k = 0;
    const next = () => {
      if (id !== job) return;
      const t0 = Date.now();
      while (k < us.length && Date.now() - t0 < 40){ postMessage({ type: "slice", id: m.id, k, n: us.length, hu: reconSlice(us[k]).hu }); k++; }
      if (k < us.length) setTimeout(next, 0); else postMessage({ type: "volume-done", id: m.id });
    };
    next();
  }
};
