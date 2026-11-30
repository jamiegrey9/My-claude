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
const BOFF = { housing: [-10, -26], envelope: [-14, -30], stator: [6, -26], rotor: [10, -34], stem: [-2, -36], anode: [-16, -30], filament: [-24, 18], cathode: [-30, 14], window: [30, 6], filter: [32, 8], collimator: [-26, 8], phantom: [-30, -16], detector: [30, 10], console: [10, -20], stand: [18, -10], "cathode-cable": [-16, -20], "anode-cable": [16, -20] };
const X = {
  O: [OX, OY], ex: [K, 0], ey: [0, 0], ez: [0, -K],
  anchorPx: Object.fromEntries(Object.entries(ANCH).map(([k2, v]) => [k2, p2(v)])),
  world: { ZA, FX, FZ, COLLZ0: COLL.z0, COLLZ1: COLL.z1, APERTURE, DET_Z, FIELD, WEDGE, WEDGE_STEPS, LINING: 42.4 },
  spot: SPOT, fil: FIL, inset: INSET, anodeC: ANODE_C,
};

const FONTS = "https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap";

const CSS = `
html:root:root{
  /* Layout: same one-screen grid; look: a drafting sheet, white ink on blueprint paper, hatched sections, amber only for energy */
  --paper:#0f3f78;--paper-deep:#0b3264;--ink-line:#eaf4ff;
  --bg:#0a2e5c;--surface:#0f3f78;--ink:#f2f8ff;--ink-2:#c4dbf5;--muted:#8fb3db;--rule:#4f7fb5;
  --accent:#ffcc4d;--accent-soft:#ffcc4d33;--on-accent:#0a2440;--heat:#ffcc4d;--heat-soft:#ffcc4d33;--e:#ffffff;--light:#ffffff;
  --font-display:"Barlow Condensed","Arial Narrow",ui-sans-serif,system-ui,sans-serif;
  --font-body:"Barlow",ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
  --font-mono:"IBM Plex Mono",ui-monospace,Menlo,Consolas,monospace;
  color-scheme:dark;
}
body{background-color:#0a2e5c;background-image:linear-gradient(#ffffff0a 1px,transparent 1px),linear-gradient(90deg,#ffffff0a 1px,transparent 1px);background-size:24px 24px}
.app{background:transparent}
.top h1{font:600 clamp(24px,2.6vw,34px)/1 var(--font-display);text-transform:uppercase;letter-spacing:.06em}
.top .eyebrow{color:var(--accent)}
.figure-card{background:var(--paper);border:1px solid #eaf4ff80;border-radius:2px;box-shadow:none}
.corner{color:#c4dbf5;letter-spacing:.12em}
.corner.tl{display:none}
.corner.tr{top:16px;right:18px}
.corner.br{color:#eaf4ff;bottom:14px;right:18px;text-transform:uppercase}
.dock{border-top:1px solid #eaf4ff55;background:var(--paper-deep)}
.dock .grp{color:var(--accent)}
.chip{background:transparent;border:1px solid #eaf4ff70;border-radius:2px;color:#eaf4ff;font:500 12px/1 var(--font-mono);text-transform:uppercase;letter-spacing:.02em}
.chip:hover{background:#ffffff14}
.chip[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.chip .n{display:inline-block;min-width:1.4em;margin-right:6px;padding-right:6px;border-right:1px solid currentColor;opacity:.8}
.card{background:var(--paper);border:1px solid #eaf4ff80;border-radius:2px;box-shadow:none}
.card h2{font:600 13px/1 var(--font-display);letter-spacing:.16em;color:var(--accent)}
.card h2 small{color:var(--muted);font-family:var(--font-mono);letter-spacing:.02em}
.now h3{font:600 21px/1.1 var(--font-display);text-transform:uppercase;letter-spacing:.04em}
.now p{color:#dceafa}
ol.steps button{border:1px solid #eaf4ff70;border-radius:2px;background:transparent;color:#c4dbf5;font-family:var(--font-mono)}
ol.steps button.done{color:#eaf4ff;border-color:#eaf4ffaa}
ol.steps button[aria-current="step"]{background:#eaf4ff;color:var(--paper);border-color:#eaf4ff}
.btn{border:1px solid #eaf4ff90;background:transparent;color:#eaf4ff;border-radius:2px;font:600 14px/1 var(--font-display);text-transform:uppercase;letter-spacing:.1em}
.btn:hover{background:#ffffff14}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent)}
.seg{border:1px solid #eaf4ff70;border-radius:2px}
.seg button{font:500 12px/1 var(--font-mono);text-transform:uppercase;color:#c4dbf5}
.seg button[aria-pressed="true"]{background:#eaf4ff;color:var(--paper)}
.ctl input[type=range]{accent-color:var(--accent)}
.ctl label,.ctl .lab{color:#c4dbf5;text-transform:uppercase}
.note{color:#9fc0e4}
.pop{background:var(--paper);border:1px solid #eaf4ff;border-radius:2px;box-shadow:0 20px 40px -20px #000a}
.pop .grp{color:var(--accent)}
.pop h3{font:600 21px/1.1 var(--font-display);text-transform:uppercase;letter-spacing:.04em}
.pop .role{color:var(--accent)}
.pop p{color:#dceafa}
.pop dt{color:#9fc0e4}
.pop-line{border-color:var(--accent);background:var(--paper)}
.hover-tag{background:var(--paper);color:#eaf4ff;border:1px solid #eaf4ff;border-radius:2px;text-transform:uppercase}
.grip{background:var(--accent);color:var(--on-accent);border:0;border-radius:2px;text-transform:uppercase}
.view3d{filter:drop-shadow(0 0 1px #eaf4ff) drop-shadow(0 12px 18px #0007)}
/* drawing */
.tb-big{font:600 11px var(--font-display);fill:#eaf4ff;letter-spacing:.08em}
.tb{font:500 7px var(--font-mono);fill:#c4dbf5;letter-spacing:.04em}
.dn{font:500 6.5px var(--font-mono);fill:#c4dbf5;letter-spacing:.08em}
.dim{font:600 9px var(--font-mono);fill:#eaf4ff}
.balloon circle{fill:var(--paper);stroke:#eaf4ff;stroke-width:.9}
.balloon text{font:600 8px var(--font-mono);fill:#eaf4ff;text-anchor:middle;dominant-baseline:central}
.balloon line{stroke:#eaf4ff;stroke-width:.6}
.balloon .tip{fill:#eaf4ff}
.balloon{cursor:pointer}
.balloon:hover circle,.balloon[data-on] circle{fill:var(--accent);stroke:var(--accent)}
.balloon:hover text,.balloon[data-on] text{fill:var(--on-accent)}
.balloons{opacity:calc(1 - (var(--zk,1) - 1) * .7);transition:opacity .2s}
.sheet{opacity:calc(1 - (var(--zk,1) - 1) * 2.5)}
.stage[data-lifted] .balloons,.stage[data-focus] .annot{opacity:.35}
/* parts */
.part{transition:opacity .25s}
.part:hover path,.part:hover rect,.part:hover circle{stroke:#ffffff}
.part[data-sel] path,.part[data-sel] rect,.part[data-sel] circle{stroke:var(--accent)!important}
.stage[data-lifted] .part{opacity:.5}
.lift-layer{filter:drop-shadow(0 10px 12px #0008)}
.ghost{pointer-events:none}
.ghost *{fill:none!important;stroke:#eaf4ff!important;stroke-opacity:.6;stroke-width:.7!important;stroke-dasharray:3 2.5}
.ghost .rotor-stripes,.ghost text{display:none}
/* effects */
.fil{stroke:color-mix(in oklab,#eaf4ff,#ffcc4d calc(var(--fil,0)*100%))}
.fil-glow{opacity:calc(var(--fil,0)*.9)}
.spot-glow{opacity:var(--hot,0)}
.track-hot{opacity:var(--hot,0)}
.beam-in{opacity:var(--beam,0)}
.beam-out{opacity:var(--beam,0)}
.det-glow{opacity:calc(var(--img,0)*.9)}
.coil{transition:fill .3s}
.stage[data-spin] .coil{fill:#ffcc4d55}
.stage[data-hv] .expose{fill:#ffcc4d}
.electrons circle,.cloud circle{fill:#ffffff}
.electrons .tail{stroke:#ffffff;stroke-width:1.2;stroke-linecap:round;opacity:.5;stroke-dasharray:2 2}
.photons path{fill:none;stroke:#ffcc4d;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}
.rotor-stripes line{stroke:#eaf4ff;stroke-width:1;stroke-linecap:round}
.inset{opacity:var(--spin,0);transition:opacity .3s;pointer-events:none}
.inset-label{font:600 10px var(--font-display);fill:#eaf4ff;letter-spacing:.12em}
.inset-sub{font:500 7px var(--font-mono);fill:#c4dbf5;letter-spacing:.08em}
.inset-slots line{stroke:#eaf4ff;stroke-width:1.6;stroke-linecap:round}
.inset-trail path{fill:none;stroke-linecap:butt;stroke-width:8}
.inset-spot{opacity:var(--hot,0)}
.inset-sparks circle{fill:#ffffff}
/* result views */
.tabs{display:flex;gap:4px;margin:-2px 0 10px}
.tabs button{font:500 12px/1 var(--font-mono);padding:6px 10px;border-radius:2px;border:1px solid #eaf4ff70;background:transparent;color:#c4dbf5;cursor:pointer;text-transform:uppercase}
.tabs button[aria-selected="true"]{background:#eaf4ff;color:var(--paper)}
.view{min-height:0;display:grid;align-content:start}
.view[hidden]{display:none}
.wedge-img{display:grid;grid-template-columns:repeat(6,1fr);border:1px solid #eaf4ff80;gap:1px;background:#eaf4ff80}
.wedge-img div{aspect-ratio:1/1.25;background:var(--paper-deep);transition:background .6s}
.wedge-lab{display:grid;grid-template-columns:repeat(6,1fr);font:500 10px/1.3 var(--font-mono);color:#9fc0e4;text-align:center;margin-top:5px}
.caption-quiet{color:#9fc0e4}
.spec{width:100%;height:auto;display:block;overflow:visible;max-height:150px}
.spec text{font:500 9.5px var(--font-mono);fill:#9fc0e4}
.spec .ax{stroke:#eaf4ff;stroke-width:1}
.spec .grid{stroke:#eaf4ff40;stroke-width:1;stroke-dasharray:2 3}
.spec .area{fill:#ffcc4d;fill-opacity:.15}
.spec .line{fill:none;stroke:#ffcc4d;stroke-width:2;stroke-linejoin:round}
.spec .mean{stroke:#eaf4ff;stroke-width:1;stroke-dasharray:4 2}
.spec .lab{fill:#eaf4ff}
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
  cells.forEach((c, i) => { c.style.background = on ? "hsl(212 55% " + (6 + 74 * (1 - Math.pow(M.steps[i], .55))).toFixed(0) + "%)" : ""; });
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
const RT = IN.r - 19;
const arcAt = (a0, a1, r) => { const p0 = [IN.x + Math.cos(a0) * r, IN.y + Math.sin(a0) * r], p1 = [IN.x + Math.cos(a1) * r, IN.y + Math.sin(a1) * r]; return "M" + f1(p0[0]) + " " + f1(p0[1]) + "A" + r + " " + r + " 0 0 1 " + f1(p1[0]) + " " + f1(p1[1]); };
function drawInset(cur, dt){
  slots.forEach((ln, i) => { const a = rot + i * Math.PI / 4; ln.setAttribute("x1", f1(IN.x + Math.cos(a) * 18)); ln.setAttribute("y1", f1(IN.y + Math.sin(a) * 18)); ln.setAttribute("x2", f1(IN.x + Math.cos(a) * (IN.r - 9))); ln.setAttribute("y2", f1(IN.y + Math.sin(a) * (IN.r - 9))); });
  const spot = Math.PI / 2, step = .11;
  trail.forEach((p, i) => {
    const a0 = spot + i * step, a1 = a0 + step + .01;
    const heat = cur.hot * Math.pow(1 - i / TRAIL, 1.6);
    p.setAttribute("d", arcAt(a0, a1, RT));
    p.setAttribute("stroke", "hsl(" + (44 - 14 * (i / TRAIL)) + " 100% " + (65 - 20 * (i / TRAIL)) + "%)");
    p.setAttribute("opacity", heat.toFixed(2));
  });
  sparks.forEach((s2) => { const a = spot + (Math.random() - .5) * .25, r = RT + (Math.random() - .5) * 8; s2.setAttribute("cx", f1(IN.x + Math.cos(a) * r)); s2.setAttribute("cy", f1(IN.y + Math.sin(a) * r)); s2.setAttribute("opacity", cur.hv > .5 && Math.random() < .5 ? .9 : 0); });
  const ac = toScreen(S2(X.anodeC[0], X.anodeC[1] + 20));
  const d = [ac[0] - IN.x, ac[1] - IN.y], n = Math.hypot(...d) || 1;
  link.setAttribute("x1", f1(IN.x + d[0] / n * (IN.r + 6))); link.setAttribute("y1", f1(IN.y + d[1] / n * (IN.r + 6)));
  link.setAttribute("x2", f1(ac[0])); link.setAttribute("y2", f1(ac[1]));
}

/* balloons pick parts */
$$(".balloon").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); window.sim && sim.select(b.dataset.pick); }));
$$(".chip").forEach((c, i) => { const n = document.createElement("span"); n.className = "n"; n.textContent = DATA.NUM[c.dataset.pick]; c.prepend(n); });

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
  palette3d: () => ({ hi: 0x2f6fb5, mid: 0x235c9c, lo: 0x174a85, lead: 0x1b3d6e, copper: 0x2a66a8, alu: 0x2f6fb5, glass: 0x9cc8f0, heat: 0xffcc4d, ink: 0xeaf4ff, edge: 0xeaf4ff, edgeA: .95, glassA: .18, grad: [170, 200, 230, 255] }),
});
`;

const NUM = Object.fromEntries(Object.keys(PARTS).map((id, i) => [id, i + 1]));
const C0 = p2([0, ZA]);
const balloons = Object.entries(X.anchorPx).map(([id, a]) => {
  let d = [a[0] - C0[0], a[1] - C0[1]]; const n = Math.hypot(...d) || 1; d = [d[0] / n, d[1] / n];
  const off = BOFF[id] || [d[0] * 26, d[1] * 26 - 6];
  const b = [Math.min(W - 22, Math.max(22, a[0] + off[0])), Math.min(H - 22, Math.max(22, a[1] + off[1]))];
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = [b[0] - (b[0] - a[0]) / L * 7, b[1] - (b[1] - a[1]) / L * 7];
  return '<g class="balloon" data-pick="' + id + '"><line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '"/><circle class="tip" cx="' + a[0] + '" cy="' + a[1] + '" r="1.2"/><circle cx="' + b[0].toFixed(1) + '" cy="' + b[1].toFixed(1) + '" r="7"/><text x="' + b[0].toFixed(1) + '" y="' + b[1].toFixed(1) + '">' + NUM[id] + '</text></g>';
}).join("");
const svgOut = build().replace("<!--balloons-->", '<g class="balloons">' + balloons + "</g>");
const html = pageHtml({
  fonts: FONTS,
  title: "X-Ray Tube Assembly",
  eyebrow: "Drawing XT-01 · rotating-anode X-ray tube",
  lede: "A working drawing of a hospital X-ray tube. Press Play to run one exposure, or click any part or numbered balloon to pull it out and turn it in 3D. Not to scale; motion slowed.",
  figLabel: "Section A–A",
  svg: svgOut,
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
  data: { X, PARTS, STEPS: STEPS_TEXT, ACTS, W, H, MODELS: models(), K, VIEW: [0, 1, 0], processName: "Exposure", NUM },
  script: SCRIPT,
});
writeFileSync("xray-blueprint.html", html);
writeFileSync("xray-blueprint-standalone.html", standalone(html));
console.log("wrote xray-blueprint.html", (html.length / 1024).toFixed(0) + " KB");
