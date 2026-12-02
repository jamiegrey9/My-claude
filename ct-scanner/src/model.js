// Created by Jamie Farshadi (jamie.farshadi@nhs.net)
/* ===== CT model: technique, dose, phantom patient, scout, smart mA, projections and FBP =====
   Everything the page shows comes from here, so captions, animation and images agree. */
const PAT = DATA.PAT, Wd = DATA.X.world;
const NG = 96, DX = 5;                       // reconstruction grid: 96 × 96 pixels of 5 mm (48 cm field)
const HC = Wd.ZI - Wd.ZT_SCAN;               // isocentre height above the tabletop (mm)
const NB = 137, NV = 120;                    // detector bins (5 mm) and views over 180°
const MU_W120 = 0.0192;                      // water, per mm, at 120 kV (effective energy ≈ 60–70 keV)

const tech = { kv: 120, rot: 0.5, coll: 40, pitch: 1.0, ma: 200, smart: true };

function torsoAB(u){
  const T = PAT.TORSO;
  if (u <= T[0][0]) return [T[0][1], T[0][2]];
  for (let i = 1; i < T.length; i++) if (u <= T[i][0]){ const t = (u - T[i-1][0]) / (T[i][0] - T[i-1][0]), s = t*t*(3-2*t); return [T[i-1][1] + (T[i][1]-T[i-1][1])*s, T[i-1][2] + (T[i][2]-T[i-1][2])*s]; }
  const L = T[T.length-1]; return [L[1], L[2]];
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ramp = (u, a, b) => clamp((u - a) / (b - a), 0, 1);
const bump = (u, a, b, ea, eb) => Math.sqrt(Math.min(ramp(u, a, a + ea), ramp(u, b, b - eb)));

/* ---------- technique → timing and dose ---------- */
function plan(){
  const L = PAT.SCAN.u1 - PAT.SCAN.u0;
  const feed = tech.pitch * tech.coll;                 // table travel per rotation
  const over = tech.coll * (0.5 + 0.5 * tech.pitch);   // over-ranging: extra length at the ends (simplified)
  const travel = L + over;
  const nRot = travel / feed;
  const time = nRot * tech.rot;
  const speed = feed / tech.rot;
  const ob = (tech.coll + 2.5) / tech.coll;            // over-beaming: beam ≈ 2.5 mm longer than the active rows
  const meanMA = tech.smart ? tech.ma * ATCM.meanFactor : tech.ma;
  const kvOut = Math.pow(tech.kv / 120, 2.2);          // output ∝ kV^≈2.2 (≈ +40 % for 120 → 140 kV)
  const ctdivol = 6.6 * (meanMA * tech.rot / 100) * kvOut * ob / tech.pitch;
  const ctdiFixed = 6.6 * (tech.ma * tech.rot / 100) * kvOut * ob / tech.pitch;
  const dlp = ctdivol * travel / 10;
  return { L, feed, over, travel, nRot, time, speed, ob, meanMA, ctdivol, ctdiFixed, dlp, E: dlp * 0.017, rows: Math.round(tech.coll / 0.625),
    useful: L / travel / ob };
}

/* ---------- phantom: HU of the mock patient at (u, y, h), 120 kV values, with material class ---------- */
// classes: 0 soft, 1 fat, 2 bone, 3 iodine (contrast-enhanced), 4 metal, 5 air/lung
function rng(seed){ let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const VESSELS = (() => { const r = rng(11); const out = []; for (const s of [-1, 1]) for (let i = 0; i < 16; i++){ const u1 = 345 + r() * 250, ang = (r() - .5) * 2.4; out.push({ s, u0: 470, y0: s * 0.22, h0: 1.1, u1, y1: s * (0.30 + 0.42 * Math.abs(Math.cos(ang)) * r() + 0.12), h1: 1.0 + 0.55 * Math.sin(ang), r0: 5.5, r1: 1.6 }); } return out; })();
const BOWEL = (() => { const r = rng(7); const out = []; for (let i = 0; i < 26; i++) out.push({ u0: 740 + r() * 190, len: 40 + r() * 70, y: (r() - .5) * 220, hf: 1.1 + r() * 0.75, r: 14 + r() * 10, gas: r() < 0.45 }); return out; })();

function sliceShapes(u, mode){
  // returns a function (y, h) → [HU, class] for this u
  const [a, b] = torsoAB(u);
  const inTorso = u >= 288 && u <= 1052;
  const S = [];                                   // ellipses drawn in order: [cy, ch, ry, rh, HU, cls]
  const E = (cy, ch, ry, rh, hu, cls) => { if (ry > 0.5 && rh > 0.5) S.push([cy, ch, ry, rh, hu, cls]); };
  // lungs, heart, mediastinum
  const lr = bump(u, 335, 600, 110, 40), ll = bump(u, 335, 615, 110, 40);
  E(-0.47*a, b + 4, 0.37*a*lr, 0.72*b*lr, -820, 5);
  E(0.47*a, b + 4, 0.37*a*ll, 0.72*b*ll, -820, 5);
  if (u > 300 && u < 430) E(0, b + 0.3*b, 9, 9, -950, 5);                   // trachea
  const hf = bump(u, 440, 595, 50, 45);
  E(0.10*a, b + 0.30*b, 0.31*a*hf, 0.44*b*hf, 90, 3);                         // heart wall
  E(0.10*a, b + 0.30*b, 0.23*a*hf, 0.33*b*hf, 150, 3);                        // blood pool (contrast)
  // abdomen
  const lv = bump(u, 560, 800, 45, 90);
  E(-0.40*a, b + 6, 0.50*a*lv, 0.76*b*lv, 110, 3);                            // liver
  const sp = bump(u, 590, 705, 30, 30);
  E(0.60*a, 0.85*b, 0.21*a*sp, 0.33*b*sp, 120, 3);                            // spleen
  const st = bump(u, 585, 705, 25, 30);
  E(0.30*a, 1.35*b, 0.22*a*st, 0.30*b*st, 20, 0);                             // stomach
  if (st > 0) E(0.30*a, 1.52*b, 0.15*a*st, 0.12*b*st, -900, 5);               // gas in stomach
  const gb = bump(u, 690, 745, 15, 15); E(-0.30*a, 1.50*b, 18*gb, 18*gb, 10, 0); // gallbladder
  const kd = bump(u, 688, 805, 25, 25);
  for (const s of [-1, 1]) E(s*0.46*a, 62, 30*kd, 42*kd, 170, 3);             // kidneys
  // pelvis
  const bl = bump(u, 935, 1010, 25, 15); E(0, 1.15*b, 55*bl, 40*bl, 10, 0);   // bladder
  const il = bump(u, 855, 955, 25, 25);
  const fh = bump(u, 955, 1012, 18, 18);
  // vessels and spine
  const ao = u > 360 && u < 935; const lum = u > 640;
  const VB = lum ? 26 : 21;
  const pitchV = lum ? 36 : 26;
  const disc = ((u - 300) % pitchV) < 5;
  return function(y, h){
    let hu = -1000, cls = 5;
    // tabletop: carbon skins with foam core, then the mattress
    if (Math.abs(y) < 235){ if (h < -6 && h >= -46) { hu = (h > -12 || h < -40) ? 400 : -900; cls = h > -12 || h < -40 ? 2 : 5; } else if (h >= -6 && h < 0) { hu = -950; cls = 5; } }
    // head, neck, arms (above the shoulders)
    if (u < 226){
      const s = Math.sqrt(Math.max(0, 1 - ((u - PAT.HEAD.uc) / PAT.HEAD.l) ** 2));
      const ra = PAT.HEAD.a * s, rb = PAT.HEAD.b * s;
      const q = (y / ra) ** 2 + ((h - PAT.HEAD.h) / rb) ** 2;
      if (q <= 1){ const qi = (y / (ra - 6)) ** 2 + ((h - PAT.HEAD.h) / (rb - 6)) ** 2; return qi <= 1 ? [35, 0] : [900, 2]; }
    }
    if (u >= 200 && u < 305){
      const q = (y / PAT.NECK.r) ** 2 + ((h - PAT.NECK.h) / PAT.NECK.r) ** 2;
      if (q <= 1){
        if (y*y + (h - 104) ** 2 < 81) return [-950, 5];
        if (y*y + (h - 62) ** 2 < 196) return [disc ? 90 : 450, 2];
        return [40, 0];
      }
    }
    for (const s of [-1, 1]){
      const A = PAT.ARMS;
      for (let i = 0; i < A.length - 1; i++){
        const [u0, y0, h0, r0] = A[i], [u1, y1, h1, r1] = A[i+1];
        if ((u - u0) * (u - u1) > 0) continue;
        const t = (u - u0) / (u1 - u0), cy = s * (y0 + (y1 - y0) * t), ch = h0 + (h1 - h0) * t, r = r0 + (r1 - r0) * t;
        const d2 = (y - cy) ** 2 + (h - ch) ** 2;
        if (d2 < r*r){ return d2 < (r * 0.26) ** 2 && i < 3 ? [700, 2] : [40, 0]; }
      }
    }
    // legs
    if (u > 995){
      for (const s of [-1, 1]){
        const L = PAT.LEGS; let cy = 0, r = 0;
        for (let i = 0; i < L.length - 1; i++) if (u >= L[i][0] && u <= L[i+1][0]){ const t = (u - L[i][0]) / (L[i+1][0] - L[i][0]); cy = L[i][1] + (L[i+1][1] - L[i][1]) * t; r = L[i][2] + (L[i+1][2] - L[i][2]) * t; }
        if (r && u > 1035){
          const d2 = (y - s*cy) ** 2 + (h - r*0.92) ** 2;
          if (d2 < r*r){ const df = (y - s*cy) ** 2 + (h - r*0.85) ** 2; return df < 13*13 ? [df > 8*8 ? 1100 : 300, 2] : d2 > (r-12)*(r-12) ? [-100, 1] : [45, 0]; }
        }
      }
    }
    if (!inTorso) return [hu, cls];
    const yy = Math.abs(y) / a, hh = (h - b) / b;
    const q = Math.pow(yy, 2.4) + Math.pow(Math.abs(hh), 2.4);
    if (q > 1) return [hu, cls];
    const rho = Math.pow(q, 1 / 2.4);
    hu = 40; cls = 0;
    const fatT = 16 / Math.min(a, b);
    if (rho > 1 - fatT) { hu = -100; cls = 1; }
    for (const [cy, ch, ry, rh, v, c] of S){ if (((y - cy) / ry) ** 2 + ((h - ch) / rh) ** 2 <= 1){ hu = v; cls = c; } }
    // pulmonary vessels branching out from each hilum
    if (u > 340 && u < 600) for (const vs of VESSELS){
      if ((u - vs.u0) * (u - vs.u1) > 0) continue;
      const t = (u - vs.u0) / (vs.u1 - vs.u0), cy = (vs.y0 + (vs.y1 - vs.y0) * t) * a, ch = (vs.h0 + (vs.h1 - vs.h0) * t) * b, rr = vs.r0 + (vs.r1 - vs.r0) * t;
      if (hu < -500 && (y - cy) ** 2 + (h - ch) ** 2 < rr * rr) { hu = 150; cls = 3; }
    }
    // bowel loops
    if (u > 735 && u < 960) for (const bw of BOWEL){
      if (u < bw.u0 || u > bw.u0 + bw.len) continue;
      const d2 = (y - bw.y) ** 2 + (h - bw.hf * b) ** 2;
      if (d2 < bw.r * bw.r){ if (bw.gas && d2 < (bw.r - 4) ** 2) { hu = -900; cls = 5; } else { hu = 35; cls = 0; } }
    }
    // pelvic bones
    if (il > 0) for (const s of [-1, 1]){
      const e = ((y - s*0.56*a) / (0.34*a)) ** 2 + ((h - 0.62*b) / (0.48*b)) ** 2;
      if (e < 1 && e > 0.70 && Math.abs(y) > 0.40*a && h > 0.25*b) { hu = 650; cls = 2; }
    }
    if (il > 0 && ((y / (46*il)) ** 2 + ((h - 38) / 20) ** 2 < 1)) { hu = 450; cls = 2; }  // sacrum
    if (fh > 0) for (const s of [-1, 1]){
      const d2 = (y - s*0.52*a) ** 2 + (h - 0.78*b) ** 2, R = 24*fh;
      const metal = mode === "metal" && s > 0;
      if (metal && d2 < (R + 2) ** 2) { hu = 12000; cls = 4; }
      else if (d2 < (R + 4) ** 2) { hu = d2 > R*R ? 950 : 500; cls = 2; }
    }
    if (u > 990 && u < 1015 && (y / 22) ** 2 + ((h - (2*b - 22)) / 11) ** 2 < 1) { hu = 600; cls = 2; } // pubic symphysis
    // ribs: sloping bands near the body wall
    if (u > 335 && u < 735 && rho > 0.80 && rho < 0.905){
      const phi = Math.atan2(yy, -hh);
      if (phi > 0.38 && phi < 2.55){
        const k = (u - 335 - 42 * phi) / 24;
        if (k >= 0 && k < 12.5 && (k - Math.floor(k)) * 24 < 9) { hu = 700; cls = 2; }
      }
    }
    if (u > 380 && u < 565 && (y / 16) ** 2 + ((h - (2*b - 14)) / 7) ** 2 < 1) { hu = 520; cls = 2; } // sternum
    if (u > 335 && u < 470) for (const s of [-1, 1]) if (((y - s*0.58*a) / 48) ** 2 + ((h - 28) / 7) ** 2 < 1) { hu = 520; cls = 2; } // scapulae
    // aorta and IVC (contrast)
    if (ao) { if (u < 925) { if ((y - 18) ** 2 + (h - 74) ** 2 < 169) { hu = 180; cls = 3; } } }
    if (u > 925 && u < 990) for (const s of [-1, 1]) if ((y - s*(30 + (u-925)*0.8)) ** 2 + (h - 72) ** 2 < 64) { hu = 180; cls = 3; }
    if (u > 570 && u < 930 && (y + 24) ** 2 + (h - 70) ** 2 < 144) { hu = 120; cls = 3; }
    // spine: vertebral body, canal, spinous process, discs
    const vb2 = y*y + (h - 46) ** 2;
    if (vb2 < VB*VB) { hu = disc ? 90 : (vb2 > (VB-3) ** 2 ? 800 : 300); cls = 2; }
    if (y*y + (h - 19) ** 2 < 64) { hu = 20; cls = 0; }
    if (!disc && Math.abs(y) < 5 && h > 4 && h < 13) { hu = 600; cls = 2; }
    if (!disc && Math.abs(Math.abs(y) - 13) < 6 && h > 11 && h < 26) { hu = 600; cls = 2; }
    return [hu, cls];
  };
}

/* ---------- rasterise one slice at the current kV ---------- */
const KV = () => ({ w: MU_W120 * Math.pow(120 / tech.kv, 0.3), bone: Math.pow(120 / tech.kv, 0.6), iod: Math.pow(120 / tech.kv, 1.1), fat: Math.pow(120 / tech.kv, 0.15), metal: Math.pow(120 / tech.kv, 0.7) });
function raster(u, mode, n = NG, dx = DX){
  const f = sliceShapes(u, mode), k = KV();
  const mu = new Float32Array(n * n), bone = new Float32Array(n * n), hu = new Float32Array(n * n);
  for (let j = 0; j < n; j++){
    const h = HC + ((n - 1) / 2 - j) * dx;
    for (let i = 0; i < n; i++){
      const y = (i - (n - 1) / 2) * dx;
      let [H, c] = f(y, h);
      if (c === 2) H *= k.bone; else if (c === 3) H = 40 + (H - 40) * k.iod; else if (c === 1) H *= k.fat; else if (c === 4) H *= k.metal;
      const m = Math.max(0, k.w * (1 + H / 1000));
      mu[j*n + i] = m; hu[j*n + i] = H;
      if (c === 2 || c === 4) bone[j*n + i] = m - k.w;
    }
  }
  return { mu, bone, hu, muw: k.w };
}

/* ---------- scout (AP scanned projection radiograph) and smart mA ---------- */
const ATCM = { meanFactor: 0.8, pRef: 6.3 };
let SCOUT = null;
function makeScout(){
  const { u0, u1 } = PAT.SCOUT, rows = Math.round((u1 - u0) / 5) + 1;
  const img = new Float32Array(rows * NG), mask = new Uint8Array(rows * NG);
  const pAP = new Float32Array(rows), pLAT = new Float32Array(rows);
  for (let r = 0; r < rows; r++){
    const u = u0 + r * 5;
    const R = raster(u, "none");
    for (let i = 0; i < NG; i++){ let s = 0; for (let j = 0; j < NG; j++){ const h = HC + ((NG - 1) / 2 - j) * DX; if (h >= 0) s += R.mu[j*NG + i]; else s += R.mu[j*NG + i] * 0.4; } img[r*NG + i] = s * DX; mask[r*NG + i] = s * DX > 0.6 ? 1 : 0; }
    let ap = 0; for (let i = NG/2 - 3; i < NG/2 + 3; i++) ap += img[r*NG + i]; pAP[r] = ap / 6;
    let lat = 0; for (let j = 0; j < NG; j++){ const h = HC + ((NG - 1) / 2 - j) * DX; if (h < 40 || h > 200) continue; let s = 0; for (let i = 0; i < NG; i++) s += R.mu[j*NG + i]; lat = Math.max(lat, s * DX); } pLAT[r] = lat;
  }
  SCOUT = { img, mask, rows, u0, u1, pAP, pLAT };
  // smart mA: mA ∝ exp(α (p − p_ref)), clamped; p_ref is the attenuation of a "reference" patient
  ATCM.pRef = 0;
  const vals = [];
  for (let r = 0; r < rows; r++){ const u = u0 + r*5; if (u >= PAT.SCAN.u0 && u <= PAT.SCAN.u1) vals.push(0.5 * (pAP[r] + pLAT[r])); }
  vals.sort((x, y) => x - y);
  ATCM.pRef = vals[Math.floor(vals.length * 0.92)];
  let s = 0, n = 0;
  for (let u = PAT.SCAN.u0; u <= PAT.SCAN.u1; u += 5) for (let a = 0; a < 16; a++){ s += maFactor(u, a / 16 * Math.PI); n++; }
  ATCM.meanFactor = s / n;
}
const ALPHA = 0.8;
function pathAt(u, theta){
  if (!SCOUT) return 6;
  const r = clamp(Math.round((u - SCOUT.u0) / 5), 0, SCOUT.rows - 1);
  const c = Math.cos(theta), s = Math.sin(theta);
  return SCOUT.pAP[r] * c * c + SCOUT.pLAT[r] * s * s;
}
function maFactor(u, theta){ return clamp(Math.exp(ALPHA * (pathAt(u, theta) - ATCM.pRef)), 0.3, 2.0); }
function maAt(u, theta){ return tech.smart ? tech.ma * maFactor(u, theta) : tech.ma; }

/* ---------- projections, noise, filter, back-projection (parallel beam, 180°) ---------- */
const COS = new Float32Array(NV), SIN = new Float32Array(NV);
for (let v = 0; v < NV; v++){ const p = v * Math.PI / NV; COS[v] = Math.cos(p); SIN[v] = Math.sin(p); }
const XC = new Float32Array(NG), YC = new Float32Array(NG);
for (let i = 0; i < NG; i++){ XC[i] = (i - (NG - 1) / 2) * DX; YC[i] = ((NG - 1) / 2 - i) * DX; }
function project(mu){
  // pixel-driven projector: each pixel is split into 2 × 2 sub-pixels and spread linearly onto 5 mm bins
  const p = new Float32Array(NV * NB), c0 = (NB - 1) / 2, q = DX / 4;
  for (let v = 0; v < NV; v++){
    const cv = COS[v], sv = SIN[v], row = v * NB;
    const o = [(-q * cv - q * sv) / DX, (q * cv - q * sv) / DX, (-q * cv + q * sv) / DX, (q * cv + q * sv) / DX];
    for (let j = 0; j < NG; j++){
      const ys = YC[j] * sv;
      for (let i = 0; i < NG; i++){
        const m = mu[j*NG + i]; if (!m) continue;
        const t0 = (XC[i] * cv + ys) / DX + c0, mm = m * DX * 0.25;
        for (let s = 0; s < 4; s++){
          const t = t0 + o[s], b = t | 0, w = t - b;
          if (b < 0 || b >= NB - 1) continue;
          p[row + b] += mm * (1 - w); p[row + b + 1] += mm * w;
        }
      }
    }
  }
  return p;
}
function gauss(r){ let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * v); }
const NOISE_K = 1.8e5;  // photons per ray per view at 100 mA·s-equivalent; tuned so default soft-tissue noise ≈ 10 HU
function measure(p, u, opts = {}){
  // turns true line integrals into what the detectors would report: quantum noise, starvation, artefacts
  const r = rng(opts.seed || 1234 + Math.round(u)), out = new Float32Array(p.length);
  const kvOut = Math.pow(tech.kv / 120, 2.2);
  for (let v = 0; v < NV; v++){
    const theta = v * Math.PI / NV;
    const N0 = NOISE_K * (maAt(u, theta) * tech.rot / 100) * kvOut * (tech.kv / 120) / tech.pitch;
    for (let b = 0; b < NB; b++){
      let pv = p[v*NB + b];
      if (opts.bh) pv = opts.bh[v*NB + b];
      const N = N0 * Math.exp(-pv);
      const n = Math.max(1, N + Math.sqrt(N + 9) * gauss(r));
      out[v*NB + b] = Math.log(N0 / n);
    }
  }
  if (opts.ring) for (let v = 0; v < NV; v++){ out[v*NB + opts.ring] -= 0.2; out[v*NB + NB - 1 - opts.ring] -= 0.2; }
  return out;
}
// Shepp–Logan filter, applied with an FFT (zero-padded to 512 so the convolution does not wrap)
const NF = 512;
function fft(re, im, inv){
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++){ let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j){ let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1){
    const ang = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len){ let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++){ const a = i + j, b = a + len / 2; const xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
  if (inv) for (let i = 0; i < n; i++){ re[i] /= n; im[i] /= n; }
}
const KF = (() => { const re = new Float64Array(NF), im = new Float64Array(NF); for (let n = -NF/2 + 1; n < NF/2; n++) re[(n + NF) % NF] = -2 / (Math.PI * Math.PI * DX * DX * (4*n*n - 1)) * DX; fft(re, im, false); for (let i = 0; i < NF; i++){ const f = Math.min(i, NF - i) / (NF / 2); re[i] *= 0.5 + 0.5 * Math.cos(Math.PI * f); } return re; })();
function filter(p){
  const q = new Float32Array(p.length), re = new Float64Array(NF), im = new Float64Array(NF);
  for (let v = 0; v < NV; v++){
    re.fill(0); im.fill(0);
    for (let b = 0; b < NB; b++) re[b] = p[v*NB + b];
    fft(re, im, false);
    for (let i = 0; i < NF; i++){ re[i] *= KF[i]; im[i] *= KF[i]; }
    fft(re, im, true);
    for (let b = 0; b < NB; b++) q[v*NB + b] = re[b];
  }
  return q;
}
function backproject(q, img, v0 = 0, v1 = NV, scale = Math.PI / NV){
  const c0 = (NB - 1) / 2;
  for (let v = v0; v < v1; v++){
    const cv = COS[v], sv = SIN[v], row = v * NB;
    for (let j = 0; j < NG; j++){
      const ys = YC[j] * sv;
      for (let i = 0; i < NG; i++){
        const t = (XC[i] * cv + ys) / DX + c0, b = t | 0, w = t - b;
        if (b < 0 || b >= NB - 1) continue;
        img[j*NG + i] += (q[row + b] * (1 - w) + q[row + b + 1] * w) * scale;
      }
    }
  }
  return img;
}
const toHU = (img, muw) => { const o = new Float32Array(img.length); for (let i = 0; i < img.length; i++) o[i] = 1000 * (img[i] - muw) / muw; return o; };

// One complete slice: true anatomy → measured sinogram → filtered back-projection (HU)
function reconSlice(u, mode = "none"){
  const R = raster(u, mode === "metal" ? "metal" : "none");
  let p = project(R.mu);
  const opts = {};
  if (mode === "motion"){
    // breathing during the rotation: the slice sees the diaphragm and body wall move
    const R2 = raster(u + 10, "none");
    const sc = 1.03; const mu2 = new Float32Array(NG * NG);
    for (let j = 0; j < NG; j++) for (let i = 0; i < NG; i++){ const jj = Math.round((NG-1)/2 + (j - (NG-1)/2) / sc); mu2[j*NG + i] = jj >= 0 && jj < NG ? R2.mu[jj*NG + i] : 0; }
    const p2 = project(mu2);
    for (let v = 0; v < NV; v++){ const w = 0.5 - 0.5 * Math.cos(v / NV * Math.PI * 2); for (let b = 0; b < NB; b++) p[v*NB + b] = p[v*NB + b] * (1 - w) + p2[v*NB + b] * w; }
  }
  if (mode === "bh" || mode === "metal"){
    // polychromatic beam: the longer the path, the harder the beam, so attenuation is under-measured
    const pb = project(R.bone), bh = new Float32Array(p.length);
    for (let i = 0; i < p.length; i++){ const ps = p[i] - pb[i]; bh[i] = ps - 0.004 * ps * ps + pb[i] - (mode === "metal" ? 0.05 : 0.45) * pb[i] * pb[i]; }
    opts.bh = bh;
  }
  if (mode === "ring") opts.ring = (NB - 1) / 2 - 17;
  const meas = measure(p, u, opts);
  const q = filter(meas);
  const img = backproject(q, new Float32Array(NG * NG));
  return { hu: toHU(img, R.muw), truth: R.hu, p, meas, q, muw: R.muw };
}
