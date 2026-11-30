import { writeFileSync } from "node:fs";
import { models, ZA, FX, FZ, COLL, APERTURE, DET_Z, FIELD, WEDGE, STEPS as WEDGE_STEPS, CUP, ANODE_S } from "../xray-tube/geometry.mjs";
import { PARTS as ALL_PARTS, STEPS_TEXT } from "../xray-tube/content.mjs";
const PARTS = Object.fromEntries(Object.entries(ALL_PARTS).filter(([id]) => id !== "handswitch"));
import { build, W, H, K, OX, OY, SPOT, FIL, INSET, ANODE_C } from "./scene.mjs";
import { pageHtml, standalone } from "../skills/equipment-simulator/assets/engine/page.mjs";

const ACTS = { filament: 1, cathode: 1, rotor: 2, stator: 2, stem: 2, anode: 4, envelope: 3, "cathode-cable": 3, "anode-cable": 3, console: 3, window: 5, filter: 5, housing: 5, collimator: 5, phantom: 6, detector: 6, stand: 0 };
const p2 = ([x, z]) => [+(OX + x * K).toFixed(1), +(OY - z * K).toFixed(1)];
const ANCH = {
  stand: [0, 200], detector: [FX + 40, 4], phantom: [FX - 8, 18], console: [-115, 22], collimator: [COLL.x0, 80], "cathode-cable": [-60, 228], "anode-cable": [60, 228],
  housing: [-70, ZA + 46], window: [FX, ZA - 46], filter: [FX + 14, ZA - 52], stator: [72, ZA + 31], envelope: [-40, ZA + 37], rotor: [70, ZA + 12], stem: [37, ZA + 6],
  anode: [ANODE_S + 6, ZA + 27], cathode: [-6, FZ - 7], filament: [CUP.s1, FZ],
};
const X = {
  O: [OX, OY], ex: [K, 0], ey: [0, 0], ez: [0, -K],
  anchorPx: Object.fromEntries(Object.entries(ANCH).map(([k2, v]) => [k2, p2(v)])),
  world: { ZA, FX, FZ, COLLZ0: COLL.z0, COLLZ1: COLL.z1, APERTURE, DET_Z, FIELD, WEDGE, WEDGE_STEPS, LINING: 42.4 },
  spot: SPOT, fil: FIL, inset: INSET, anodeC: ANODE_C,
};

const FONTS = "https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@400;600;700&family=JetBrains+Mono:wght@500&display=swap";

const CSS = `
html:root:root{
  /* Layout: same one-screen grid; look: deep night-blue space, bold rounded flat shapes, glowing particles */
  --bg:#12153a;--surface:#1c2058;--ink:#f3f4ff;--ink-2:#b9bdf0;--muted:#7f84c4;--rule:#2c3175;
  --accent:#ff6fb5;--accent-soft:#ff6fb533;--on-accent:#1a0d26;--heat:#ffb13b;--heat-soft:#ffb13b33;--e:#5ef2ff;--light:#5ef2ff;
  --font-display:"Fredoka","Nunito",ui-rounded,system-ui,sans-serif;
  --font-body:"Nunito",ui-rounded,system-ui,-apple-system,"Segoe UI",sans-serif;
  --font-mono:"JetBrains Mono",ui-monospace,Menlo,Consolas,monospace;
  color-scheme:dark;
}
body{background:radial-gradient(1200px 700px at 30% 10%,#20256a 0%,#12153a 60%,#0c0e2a 100%) fixed}
.app{background:transparent}
.top h1{font:700 clamp(22px,2.4vw,32px)/1.05 var(--font-display);letter-spacing:.005em}
.top .eyebrow{color:#ffb13b;letter-spacing:.16em}
.top p{color:var(--ink-2)}
.figure-card{background:radial-gradient(90% 80% at 50% 40%,#1f2468 0%,#151947 70%,#11143b 100%);border:0;border-radius:22px;box-shadow:0 20px 50px -20px #05061a,inset 0 0 0 1px #ffffff0d}
.corner{color:#8f95e0}
.corner.br{color:#c9ccff}
.dock{border-top:0;background:#141844}
.dock .grp{color:#ffb13b}
.chip{background:#252a6e;border:0;color:#d9dcff;border-radius:999px;font-family:var(--font-body);font-weight:700}
.chip:hover{background:#30368a;color:#fff}
.chip[aria-pressed="true"]{background:var(--accent);color:var(--on-accent)}
.card{background:#1c2058;border:0;border-radius:18px;box-shadow:0 12px 30px -18px #05061a,inset 0 0 0 1px #ffffff0a}
.card h2{font:700 12px/1 var(--font-display);letter-spacing:.12em;color:#ffb13b}
.card h2 small{color:var(--muted);font-family:var(--font-body)}
.now h3{font:600 20px/1.15 var(--font-display)}
.now p{color:#d3d6ff;font-size:13.5px}
ol.steps button{border:0;background:#262b70;color:#a8acef;border-radius:999px;font-family:var(--font-display);font-weight:600;font-size:13px;height:28px}
ol.steps button.done{background:#343a8f;color:#e6e8ff}
ol.steps button[aria-current="step"]{background:var(--accent);color:var(--on-accent)}
.btn{border:0;background:#2a2f78;color:#fff;border-radius:999px;font-family:var(--font-display);font-weight:600;font-size:14px;height:36px}
.btn:hover{background:#353b92}
.btn.primary{background:var(--accent);color:var(--on-accent)}
.seg{border:0;background:#262b70;border-radius:999px;padding:3px}
.seg button{border-radius:999px;font-family:var(--font-body);font-weight:700;color:#c4c8ff}
.seg button[aria-pressed="true"]{background:#ffb13b;color:#21122a}
.ctl input[type=range]{accent-color:#ffb13b}
.ctl label,.ctl .lab{font-family:var(--font-body);font-weight:700;font-size:13px;color:#c4c8ff}
.note{color:#9ea3e6}
.pop{background:#232870;border:0;border-radius:18px;box-shadow:0 24px 50px -20px #000a,inset 0 0 0 1px #ffffff12}
.pop .grp{color:#ffb13b}
.pop h3{font:600 20px/1.15 var(--font-display)}
.pop .role{color:var(--accent);font-weight:700}
.pop p{color:#d3d6ff}
.pop dt{color:#9ea3e6}
.pop .x{color:#c4c8ff}
.pop .x:hover{background:#ffffff14}
.pop-line{border-color:var(--accent);background:#1c2058}
.hover-tag{background:#ffb13b;color:#21122a;border:0;border-radius:999px;padding:6px 10px;font-family:var(--font-display);font-weight:600}
.grip{background:#ffb13b;color:#21122a;border:0;font-family:var(--font-display);font-weight:600}
.view3d{filter:drop-shadow(0 16px 24px #0008)}
/* parts */
.part{transition:opacity .25s}
.part:hover{filter:brightness(1.12)}
.part[data-sel]{filter:drop-shadow(0 0 6px #ff6fb5aa)}
.stage[data-lifted] .part{opacity:.55}
.lift-layer{filter:drop-shadow(0 14px 14px #0009)}
.ghost{pointer-events:none}
.ghost *{fill:#ffffff!important;fill-opacity:.05!important;stroke:#c9ccff!important;stroke-opacity:.55;stroke-width:1!important;stroke-dasharray:3 3;filter:none!important}
.ghost .rotor-stripes,.ghost text{display:none}
/* effects */
.fil{stroke:color-mix(in oklab,#ffe6a8,#ffffff calc(var(--fil,0)*100%))}
.fil-glow{opacity:calc(var(--fil,0)*.95)}
.spot-glow{opacity:var(--hot,0)}
.track-hot{opacity:calc(var(--hot,0)*.95);filter:drop-shadow(0 0 3px #ff8a2a)}
.beam-in{opacity:calc(var(--beam,0)*.55)}
.beam-out{opacity:calc(var(--beam,0)*.6)}
.det-glow{opacity:calc(var(--img,0)*.9);filter:drop-shadow(0 0 6px #ff6fb5)}
.coil{filter:brightness(calc(1 + var(--spin,0)*.35)) drop-shadow(0 0 calc(var(--spin,0)*3px) #ffb13b)}
.stage[data-hv] .expose{fill:#ff2f5a;filter:drop-shadow(0 0 5px #ff2f5a)}
.electrons circle,.cloud circle{fill:#5ef2ff}
.electrons .tail{stroke:#5ef2ff;stroke-width:1.6;stroke-linecap:round;opacity:.45}
.photons path{fill:none;stroke:#ff6fb5;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 2px #ff6fb5)}
.rotor-stripes line{stroke:#6b2f0f;stroke-width:2.2;stroke-linecap:round}
.inset{opacity:var(--spin,0);transition:opacity .3s;pointer-events:none}
.inset-label{font:600 12px var(--font-display);fill:#ffb13b;letter-spacing:.02em}
.inset-sub{font:600 10.5px var(--font-body);fill:#9ea3e6}
.inset-slots line{stroke:#5d668f;stroke-width:3;stroke-linecap:round}
.inset-trail path{fill:none;stroke-linecap:round;stroke-width:9}
.inset-spot{opacity:var(--hot,0)}
.inset-sparks circle{fill:#5ef2ff}
/* result views */
.tabs{display:flex;gap:6px;margin:-2px 0 10px}
.tabs button{font:600 12.5px/1 var(--font-display);padding:7px 12px;border-radius:999px;border:0;background:#262b70;color:#c4c8ff;cursor:pointer}
.tabs button[aria-selected="true"]{background:var(--accent);color:var(--on-accent)}
.view{min-height:0;display:grid;align-content:start}
.view[hidden]{display:none}
.wedge-img{display:grid;grid-template-columns:repeat(6,1fr);border-radius:12px;overflow:hidden;gap:3px;background:#12153a;padding:3px}
.wedge-img div{aspect-ratio:1/1.25;background:#2a2f78;border-radius:8px;transition:background .6s}
.wedge-lab{display:grid;grid-template-columns:repeat(6,1fr);font:600 10.5px/1.3 var(--font-body);color:#9ea3e6;text-align:center;margin-top:5px}
.caption-quiet{color:#9ea3e6}
.spec{width:100%;height:auto;display:block;overflow:visible;max-height:150px}
.spec text{font:600 10px var(--font-body);fill:#9ea3e6}
.spec .ax{stroke:#3a4095;stroke-width:1}
.spec .grid{stroke:#2c3175;stroke-width:1;stroke-dasharray:2 4}
.spec .area{fill:#ff6fb5;fill-opacity:.25}
.spec .line{fill:none;stroke:#ff6fb5;stroke-width:2.4;stroke-linejoin:round}
.spec .mean{stroke:#ffb13b;stroke-width:1.5}
.spec .lab{fill:#e6e8ff}
`;

const controls = `
<div class="ctl"><label for="kv">kVp</label><input id="kv" type="range" min="40" max="150" step="1" value="80"><output data-out="kv">80 kV</output></div>
<div class="ctl"><label for="ma">mA</label><input id="ma" type="range" min="50" max="800" step="10" value="320"><output data-out="ma">320 mA</output></div>
<div class="ctl"><span class="lab">Focus</span><div class="seg" role="group" aria-label="Focal spot"><button type="button" data-focus="small" aria-pressed="false">Small spot</button><button type="button" data-focus="large" aria-pressed="true">Large spot</button></div></div>
<p class="note" data-note></p>`;

const result = `
<div class="tabs" role="tablist"><button type="button" role="tab" data-tab="img" aria-selected="true">Image</button><button type="button" role="tab" data-tab="spec" aria-selected="false">Spectrum</button></div>
<div class="view" data-view="img"><div class="wedge-img">${Array.from({ length: 6 }, () => "<div></div>").join("")}</div><div class="wedge-lab">${["Open", "2 mm", "4 mm", "6 mm", "8 mm", "10 mm"].map((t) => `<span>${t}</span>`).join("")}</div><p class="caption-quiet" data-img-note></p></div>
<div class="view" data-view="spec" hidden><svg class="spec" viewBox="0 0 330 170" role="img" aria-label="X-ray energy spectrum"></svg><p class="caption-quiet">Photon energies in the beam after filtering. The highest energy equals the kVp.</p></div>`;

const SCRIPT = `
const { X, STEPS } = DATA;
const Wd = X.world;
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const NS = "http://www.w3.org/2000/svg";
const S2 = (x, z) => [X.O[0] + x * X.ex[0], X.O[1] + z * X.ez[1]];
const f1 = (n) => n.toFixed(1);

/* model (same physics as the line-art page) */
const MU = [[10,26.2],[15,7.96],[20,3.44],[30,1.128],[40,.5685],[50,.3681],[60,.2778],[80,.2018],[100,.1704],[150,.1378]];
const muAl = (E) => { if (E <= MU[0][0]) return MU[0][1]; for (let i = 1; i < MU.length; i++) if (E <= MU[i][0]) { const [e0,m0] = MU[i-1], [e1,m1] = MU[i]; const t = Math.log(E/e0)/Math.log(e1/e0); return Math.exp(Math.log(m0) + t*(Math.log(m1)-Math.log(m0))); } return MU[MU.length-1][1]; };
const RHO = 2.699, FILTER_CM = 0.25;
function spectrum(kv){
  const bins = [];
  for (let E = 10; E <= kv; E += 0.5){
    const raw = Math.max(0, (kv - E) / E);
    let ch = 0;
    if (kv > 69.5){ const a = Math.pow(kv/69.5 - 1, 1.63) * 9; for (const [e, w] of [[57.98,.58],[59.32,1],[67.2,.34]]) ch += a * w * Math.exp(-((E-e)**2)/(2*0.45**2)); }
    bins.push({ E, fil: (raw + ch) * Math.exp(-muAl(E) * RHO * FILTER_CM) });
  }
  return bins;
}
const tech = { kv: 80, ma: 320, focus: "large" };
function model(){
  const g = 1 + tech.kv / 511, beta = Math.sqrt(1 - 1/(g*g));
  const bins = spectrum(tech.kv);
  let n = 0, ne = 0; for (const b of bins){ n += b.fil; ne += b.fil * b.E; }
  const steps = [0, .2, .4, .6, .8, 1.0].map((t) => { let a = 0; for (const b of bins) a += b.fil * b.E * Math.exp(-muAl(b.E) * RHO * t); return a / ne; });
  return { beta, eff: 0.9e-9 * 74 * tech.kv * 1000, bins, mean: ne / n, steps };
}
let M = model();

/* effects */
const mk = (tag, parent, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const [a, v] of Object.entries(attrs)) el.setAttribute(a, v); parent.appendChild(el); return el; };
const cloud = Array.from({ length: 18 }, () => ({ el: mk("circle", $(".cloud"), { r: 1.2 }), a: Math.random()*6.28, r: Math.random(), w: .6 + Math.random()*1.6 }));
const electrons = Array.from({ length: 16 }, (_, i) => ({ tail: mk("line", $(".electrons"), { class: "tail" }), el: mk("circle", $(".electrons"), { r: 1.6 }), u: i / 16, j: Math.random() - .5 }));
const photons = Array.from({ length: 46 }, () => ({ el: mk("path", $(".photons")), live: false }));
const stripesG = $(".rotor-stripes");
const stripes = Array.from({ length: 10 }, () => mk("line", stripesG));
const [SPX, SPZ] = X.spot, [FIX, FIZ] = X.fil;

function spawnPhoton(p, beam){
  let d, through = false;
  if (Math.random() < .55){ const a = Math.random() * 6.283; d = [Math.cos(a), Math.sin(a)]; if (d[0] > -0.05 && d[1] > -0.25) d[0] = -Math.abs(d[0]) - .3; }
  else { const h = beam > .5 ? Wd.APERTURE : Wd.APERTURE * 1.7; const tx = Wd.FX + (Math.random()*2-1) * h; d = [tx - SPX, Wd.COLLZ0 - SPZ]; through = Math.abs(tx - Wd.FX) <= Wd.APERTURE && beam > .5; }
  const n = Math.hypot(...d); d = d.map((c) => c / n);
  let len;
  const tLin = d[1] !== 0 ? ((d[1] > 0 ? Wd.ZA + Wd.LINING : Wd.ZA - Wd.LINING) - SPZ) / d[1] : 1e9;
  const tEnd = d[0] !== 0 ? ((d[0] > 0 ? 122 : -122) - SPX) / d[0] : 1e9;
  len = Math.min(tLin, tEnd);
  if (d[1] < 0 && Math.abs(SPX + d[0] * tLin - Wd.FX) < 12){
    if (through){
      len = (Wd.DET_Z - SPZ) / d[1];
      const xHit = SPX + d[0] * len, wi = Math.floor((xHit - Wd.WEDGE.x0) / Wd.WEDGE.w);
      if (wi >= 0 && wi < 5 && Math.random() < 1 - M.steps[wi + 1]) len = (Wd.DET_Z + Wd.WEDGE_STEPS[wi] * .5 - SPZ) / d[1];
    } else len = (88 - SPZ) / d[1];
  }
  Object.assign(p, { d, len, t: 0, live: true, speed: 105 + Math.random() * 20, ph: Math.random() * 6 });
}
function wavePath(p){
  const L = 11, tHead = Math.min(p.t, p.len), tTail = Math.max(0, Math.min(p.t - L, p.len));
  if (tHead - tTail < .3) return "";
  const n = [-p.d[1], p.d[0]];
  let d = "";
  for (let s = tTail, i = 0; s <= tHead + .01; s += .6, i++){
    const amp = 1.5 * Math.sin(Math.PI * (s - tTail) / Math.max(1, tHead - tTail));
    const w = amp * Math.sin((s + p.ph) * 1.9);
    const x = SPX + p.d[0] * s + n[0] * w, z = SPZ + p.d[1] * s + n[1] * w;
    const q = S2(x, z); d += (i ? "L" : "M") + f1(q[0]) + " " + f1(q[1]);
  }
  return d;
}

/* result views */
const cells = $$(".wedge-img div"), imgNote = $("[data-img-note]");
function renderImage(on){
  cells.forEach((c, i) => { c.style.background = on ? "hsl(285 30% " + (6 + 74 * (1 - Math.pow(M.steps[i], .55))).toFixed(0) + "%)" : ""; });
  imgNote.textContent = on ? "Radiograph at " + tech.kv + " kVp. Thicker aluminium lets fewer X-rays through, so its square stays lighter." : "The step wedge's shadow appears here at step 7. Darker means more X-rays reached the detector.";
}
const spec = $(".spec");
const SX = (E) => 30 + (E / 150) * 290, SY = (v) => 140 - v * 112;
function drawSpectrum(){
  const bins = M.bins, top = Math.max(...bins.map((b) => b.fil), 1e-9);
  const yv = (v) => SY(Math.min(v / top, 1.12));
  const line = bins.map((b, i) => (i ? "L" : "M") + SX(b.E).toFixed(1) + " " + yv(b.fil).toFixed(1)).join("");
  let g = "";
  for (const t of [0, 50, 100, 150]) g += '<line class="grid" x1="' + SX(t) + '" x2="' + SX(t) + '" y1="20" y2="140"/><text x="' + SX(t) + '" y="156" text-anchor="middle">' + t + '</text>';
  g += '<text x="320" y="168" text-anchor="end">photon energy, keV</text><line class="ax" x1="30" x2="320" y1="140" y2="140"/>';
  g += '<path class="area" d="' + line + 'L' + SX(bins[bins.length-1].E).toFixed(1) + ' 140L' + SX(10) + ' 140Z"/><path class="line" d="' + line + '"/>';
  g += '<line class="mean" x1="' + SX(M.mean) + '" x2="' + SX(M.mean) + '" y1="18" y2="140"/><text class="lab" x="' + SX(M.mean) + '" y="12" text-anchor="middle">average</text>';
  g += '<text class="lab" x="' + (SX(tech.kv) + 3) + '" y="134">max</text>';
  if (tech.kv > 69.5){ const pk = bins.find((b) => b.E >= 59.3); g += '<text class="lab" x="' + (SX(59.3) + 6) + '" y="' + Math.max(16, yv(pk.fil) - 4).toFixed(1) + '">K lines</text>'; }
  spec.innerHTML = g;
}
$$("[data-tab]").forEach((b) => b.addEventListener("click", () => { $$("[data-tab]").forEach((x) => x.setAttribute("aria-selected", String(x === b))); $$("[data-view]").forEach((v) => v.hidden = v.dataset.view !== b.dataset.tab); }));

/* captions */
const pct = (n) => n < 1 ? n.toFixed(1) : Math.round(n);
function caption(i){
  const base = STEPS[i].body;
  if (i === 1) return base + (tech.focus === "small" ? " The short filament is lit for the small focal spot." : " The long filament is lit for the large focal spot.");
  if (i === 3) return base + " At " + tech.kv + " kVp they arrive at about " + Math.round(M.beta * 100) + " % of the speed of light.";
  if (i === 4) return "The electrons slam into the tungsten focal track. Almost all of their energy becomes heat, which is why the track glows; at " + tech.kv + " kVp only about " + pct(M.eff * 100) + " % becomes X-rays. " + (tech.kv > 69.5 ? "Above tungsten's 69.5 keV K-edge, sharp characteristic lines join the bremsstrahlung." : "Below tungsten's 69.5 keV K-edge the beam is bremsstrahlung only.");
  return base;
}

/* controls */
const kv = $("#kv"), ma = $("#ma"), note = $("[data-note]");
function readTech(){
  tech.kv = +kv.value;
  if (tech.focus === "small" && +ma.value > 300) ma.value = 300;
  tech.ma = +ma.value;
  $('[data-out="kv"]').textContent = tech.kv + " kV"; $('[data-out="ma"]').textContent = tech.ma + " mA";
  note.textContent = tech.focus === "small" ? "The small spot gives sharper detail but takes at most about 300 mA, because the heat lands on a smaller area." : "Higher kVp makes faster electrons and more penetrating X-rays; more mA sends more electrons.";
  $('text[data-disp="kV"]').textContent = String(tech.kv).padStart(3, "0"); $('text[data-disp="mA"]').textContent = String(tech.ma).padStart(3, "0").slice(-3); $('text[data-disp="ms"]').textContent = "100";
  M = model(); drawSpectrum();
  if (window.sim){ if (sim.step === 6) renderImage(true); sim.refresh(); }
}
[kv, ma].forEach((el) => el.addEventListener("input", readTech));
$$("[data-focus]").forEach((b) => b.addEventListener("click", () => { tech.focus = b.dataset.focus; $$("[data-focus]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); readTech(); }));
readTech();

/* camera zoom and the face-on inset */
const cam = $(".cam"), IN = X.inset;
const ZOOMS = [{ k: 1, x: 0, z: 140 }, { k: 2.3, x: -8, z: 128 }, { k: 1.5, x: 20, z: 146 }, { k: 2.5, x: 6, z: 128 }, { k: 2.3, x: 12, z: 130 }, { k: 1, x: 0, z: 140 }, { k: 1, x: 0, z: 140 }];
let camM = { k: 1, cx: DATA.W / 2, cy: DATA.H / 2 };
function camera(cur){
  const zk = cur.zk, t = Math.min(1, Math.max(0, (zk - 1) / 1.0));
  const f = S2(cur.fx, cur.fz);
  const cx = DATA.W / 2 + (f[0] - DATA.W / 2) * t, cy = DATA.H / 2 + (f[1] - DATA.H / 2) * t;
  camM = { k: zk, cx, cy };
  if (zk < 1.002) cam.removeAttribute("transform");
  else cam.setAttribute("transform", "translate(" + f1(DATA.W / 2) + " " + f1(DATA.H / 2) + ") scale(" + zk.toFixed(4) + ") translate(" + f1(-cx) + " " + f1(-cy) + ")");
}
const toScreen = (p) => [(p[0] - camM.cx) * camM.k + DATA.W / 2, (p[1] - camM.cy) * camM.k + DATA.H / 2];
const slotsG = $(".inset-slots"), trailG = $(".inset-trail"), sparksG = $(".inset-sparks"), link = $(".inset-link");
const slots = Array.from({ length: 8 }, () => mk("line", slotsG));
const TRAIL = 26, trail = Array.from({ length: TRAIL }, () => mk("path", trailG));
const sparks = Array.from({ length: 6 }, () => mk("circle", sparksG, { r: 1.6 }));
const RT = IN.r - 20;
const arcAt = (a0, a1, r) => { const p0 = [IN.x + Math.cos(a0) * r, IN.y + Math.sin(a0) * r], p1 = [IN.x + Math.cos(a1) * r, IN.y + Math.sin(a1) * r]; return "M" + f1(p0[0]) + " " + f1(p0[1]) + "A" + r + " " + r + " 0 0 1 " + f1(p1[0]) + " " + f1(p1[1]); };
function drawInset(cur, dt){
  slots.forEach((ln, i) => { const a = rot + i * Math.PI / 4; ln.setAttribute("x1", f1(IN.x + Math.cos(a) * 18)); ln.setAttribute("y1", f1(IN.y + Math.sin(a) * 18)); ln.setAttribute("x2", f1(IN.x + Math.cos(a) * (IN.r - 9))); ln.setAttribute("y2", f1(IN.y + Math.sin(a) * (IN.r - 9))); });
  const spot = Math.PI / 2, step = .11;
  trail.forEach((p, i) => {
    const a0 = spot + i * step, a1 = a0 + step + .01;
    const heat = cur.hot * Math.pow(1 - i / TRAIL, 1.6);
    p.setAttribute("d", arcAt(a0, a1, RT));
    p.setAttribute("stroke", "hsl(" + (20 + 30 * (i / TRAIL)) + " 100% " + (62 - 22 * (i / TRAIL)) + "%)");
    p.setAttribute("opacity", heat.toFixed(2));
  });
  sparks.forEach((s2) => { const a = spot + (Math.random() - .5) * .25, r = RT + (Math.random() - .5) * 8; s2.setAttribute("cx", f1(IN.x + Math.cos(a) * r)); s2.setAttribute("cy", f1(IN.y + Math.sin(a) * r)); s2.setAttribute("opacity", cur.hv > .5 && Math.random() < .5 ? .9 : 0); });
  const ac = toScreen(S2(X.anodeC[0], X.anodeC[1] + 20));
  const d = [ac[0] - IN.x, ac[1] - IN.y], n = Math.hypot(...d) || 1;
  link.setAttribute("x1", f1(IN.x + d[0] / n * (IN.r + 6))); link.setAttribute("y1", f1(IN.y + d[1] / n * (IN.r + 6)));
  link.setAttribute("x2", f1(ac[0])); link.setAttribute("y2", f1(ac[1]));
}

/* frame */
let rot = 0, photonClock = 0;
function onFrame(dt, calm, api){
  const cur = api.cur;
  camera(cur);
  drawInset(cur, dt);
  api.stage.toggleAttribute("data-hv", api.step >= 3);
  rot += dt * cur.spin * (calm ? 0 : 2.6);
  stripes.forEach((ln, i) => {
    const th = rot + i * (Math.PI * 2 / stripes.length), sn = Math.sin(th);
    const z = Wd.ZA + 11.6 * Math.cos(th);
    const a = S2(47, z), b = S2(93, z);
    ln.setAttribute("x1", f1(a[0])); ln.setAttribute("y1", f1(a[1])); ln.setAttribute("x2", f1(b[0])); ln.setAttribute("y2", f1(b[1]));
    ln.setAttribute("opacity", sn > 0 ? (sn * .55).toFixed(2) : 0);
  });
  const [fx, fy] = S2(FIX, FIZ), [sx, sy] = S2(SPX, SPZ);
  cloud.forEach((c) => { c.a += dt * c.w * 2; const rr = (4 + c.r * 7) * cur.fil; c.el.setAttribute("cx", f1(fx + Math.cos(c.a) * rr)); c.el.setAttribute("cy", f1(fy + Math.sin(c.a * 1.3) * rr * .8)); c.el.setAttribute("opacity", (Math.max(0, cur.fil - .3) * (1 - cur.hv * .6)).toFixed(2)); });
  const speed = calm ? 0 : .5 + .5 * (tech.kv / 150);
  electrons.forEach((e) => {
    e.u = (e.u + dt * speed) % 1;
    const u = e.u * e.u, ut = Math.max(0, e.u - .12) ** 2, sp = (1 - e.u) * 4 * e.j, spT = (1 - Math.max(0, e.u - .12)) * 4 * e.j;
    const x = fx + (sx - fx) * u, y = fy + (sy - fy) * u + sp, xt = fx + (sx - fx) * ut, yt = fy + (sy - fy) * ut + spT;
    const op = (cur.hv * Math.min(1, tech.ma / 300 + .3)).toFixed(2);
    e.el.setAttribute("cx", f1(x)); e.el.setAttribute("cy", f1(y)); e.el.setAttribute("opacity", op);
    e.tail.setAttribute("x1", f1(xt)); e.tail.setAttribute("y1", f1(yt)); e.tail.setAttribute("x2", f1(x)); e.tail.setAttribute("y2", f1(y)); e.tail.setAttribute("opacity", op * .45);
  });
  photonClock += dt * cur.emit * (calm ? 0 : 1) * (9 + tech.ma / 40);
  for (const p of photons){
    if (!p.live){ if (photonClock >= 1){ photonClock -= 1; spawnPhoton(p, cur.beam); } else { p.el.setAttribute("opacity", 0); continue; } }
    p.t += dt * p.speed;
    if (p.t > p.len + 11){ p.live = false; p.el.setAttribute("opacity", 0); continue; }
    p.el.setAttribute("d", wavePath(p));
    p.el.setAttribute("opacity", (cur.emit * .95).toFixed(2));
  }
}

const sim = window.sim = SimEngine({
  data: DATA,
  channels: { fil: .15, spin: 0, hv: 0, hot: 0, emit: 0, beam: 0, img: 0, zk: 1, fx: 0, fz: 140 },
  targets: [
    { fil: .15, spin: 0, hv: 0, hot: 0, emit: 0, beam: 0, img: 0 },
    { fil: 1, spin: 0, hv: 0, hot: 0, emit: 0, beam: 0, img: 0 },
    { fil: 1, spin: 1, hv: 0, hot: 0, emit: 0, beam: 0, img: 0 },
    { fil: 1, spin: 1, hv: 1, hot: .25, emit: 0, beam: 0, img: 0 },
    { fil: 1, spin: 1, hv: 1, hot: 1, emit: 1, beam: 0, img: 0 },
    { fil: 1, spin: 1, hv: 1, hot: 1, emit: 1, beam: 1, img: 0 },
    { fil: 1, spin: 1, hv: 1, hot: 1, emit: 1, beam: 1, img: 1 },
  ].map((t, i) => ({ ...t, zk: ZOOMS[i].k, fx: ZOOMS[i].x, fz: ZOOMS[i].z })),
  taus: { spin: .9, hot: (c, t) => (t < c ? 1.8 : .35), zk: .8, fx: .8, fz: .8 },
  caption,
  onStep: (i) => renderImage(i === 6),
  onFrame,
  readout: (api) => STEPS[api.step].title,
  busy: (api) => api.cur.spin > .01 || api.cur.emit > .01 || api.cur.hot > .01,
  palette3d: () => ({ hi: 0xf4f7ff, mid: 0x6f8de6, lo: 0x2e3a8f, lead: 0x6b7398, copper: 0xf28a3c, alu: 0xe3e9f6, glass: 0xa8e4ff, heat: 0xff8a2a, ink: 0xffffff, edge: 0x0d1033, edgeA: .35, glassA: .25, grad: [150, 150, 230, 230] }),
});
`;

const html = pageHtml({
  fonts: FONTS,
  title: "X-Ray Tube, Explained",
  eyebrow: "How a hospital X-ray tube works",
  lede: "Electrons, a spinning tungsten disc and a lot of heat. Press Play to watch one exposure, or tap any part to pull it out and spin it in 3D. Motion is slowed and not to scale.",
  figLabel: "Cutaway side view",
  svg: build(),
  parts: PARTS,
  steps: STEPS_TEXT,
  controls,
  controlsTitle: "Technique",
  controlsNote: "set on the console",
  result,
  resultTitle: "Result",
  resultNote: "what the detector sees",
  css: CSS,
  kitCss: "",
  data: { X, PARTS, STEPS: STEPS_TEXT, ACTS, W, H, MODELS: models(), K, VIEW: [0, 1, 0], processName: "Exposure" },
  script: SCRIPT,
});
writeFileSync("xray-flat.html", html);
writeFileSync("xray-flat-standalone.html", standalone(html));
console.log("wrote xray-flat.html", (html.length / 1024).toFixed(0) + " KB");
