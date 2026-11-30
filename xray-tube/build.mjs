import { writeFileSync } from "node:fs";
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { build, extras, models, P, WIDTH, HEIGHT, HS } from "./geometry.mjs";
import { PARTS, STEPS_TEXT } from "./content.mjs";
import { pageHtml, standalone } from "../skills/equipment-simulator/assets/engine/page.mjs";

const X = { ...extras(), HS };
const ACTS = { handswitch: 1, filament: 1, cathode: 1, rotor: 2, stator: 2, stem: 2, anode: 4, envelope: 3, "cathode-cable": 3, "anode-cable": 3, console: 3, window: 5, filter: 5, housing: 5, collimator: 5, phantom: 6, detector: 6, stand: 0 };

const defs = `<defs><radialGradient id="g-heat"><stop offset="0" stop-color="#fff3d6"/><stop offset=".25" stop-color="#ffb25e"/><stop offset=".6" stop-color="#ff7a1a" stop-opacity=".45"/><stop offset="1" stop-color="#ff5a00" stop-opacity="0"/></radialGradient></defs>`;
const fx = (n) => n.toFixed(1);
const svg = build()
  .replace(/(<svg[^>]*>)/, `$1${defs}`)
  .replace(`<g class="beam-out"></g>`, `<g class="beam-out fx"><path class="vol" d="${X.beamOut}"/><path class="edge" d="${X.beamEdges}"/></g>`)
  .replace(`<g class="beam-in"></g>`, `<g class="beam-in fx"><path class="wide" d="${X.beamWide}"/><path d="${X.beamIn}"/></g>`)
  .replace(`<g class="heat"></g>`, `<g class="fx"><path class="track-glow" d="${X.track}"/><circle class="spot-glow" cx="${fx(X.spot[0])}" cy="${fx(X.spot[1])}" r="9"/></g><g class="photons fx"></g>`)
  .replace(`<g class="electrons"></g>`, `<g class="electrons fx"></g>`)
  .replace(`<g class="cloud"></g>`, `<g class="cloud fx"></g><circle class="fil-glow fx" cx="${fx(X.filament[0])}" cy="${fx(X.filament[1])}" r="8"/>`);

const CSS = `
.cs.cut-be{fill:var(--anatomy-mid);fill-opacity:.5}
.cs.cut-filter{fill:var(--anatomy-hi);fill-opacity:.35}
.mirror{fill:var(--anatomy-mid);fill-opacity:.22}
.det-glow{fill:var(--accent);opacity:calc(var(--img,0)*.35)}
.filament{stroke:color-mix(in oklab,var(--anatomy-hi),var(--heat) calc(var(--f,0)*100%))!important;stroke-width:calc(.6px + var(--f,0)*.5px)}
.fil-glow{fill:url(#g-heat);opacity:calc(var(--fil,0)*.9)}
.track-glow{fill:none;stroke:var(--heat);stroke-width:2.2;opacity:calc(var(--hot,0)*.75);filter:blur(.6px)}
.spot-glow{fill:url(#g-heat);opacity:var(--hot,0)}
.beam-in path{fill:var(--accent);opacity:calc(var(--beam,0)*.22)}
.beam-in .wide{opacity:calc(var(--emit,0)*.08)}
.beam-out .vol{fill:var(--accent);opacity:calc(var(--beam,0)*.14)}
.beam-out .edge{fill:none;stroke:var(--accent);stroke-width:.6;opacity:calc(var(--beam,0)*.6);vector-effect:non-scaling-stroke}
.electrons circle,.cloud circle{fill:var(--e)}
.photons line{stroke:var(--accent);stroke-width:1.1;stroke-linecap:round}
.stage[data-spin] .part[data-part="stator"] .iso-dots circle{fill:var(--heat);opacity:.8}
.stage[data-hv] .expose-btn .iso-edge{stroke:var(--heat)!important}
.stage[data-hv] .expose-btn .iso-top{fill:var(--heat-soft)}
.tabs{display:flex;gap:4px;margin:-2px 0 8px}
.tabs button{font:500 11.5px/1 var(--font-mono);padding:6px 10px;border-radius:4px;border:1px solid var(--rule);background:transparent;color:var(--ink-2);cursor:pointer}
.tabs button[aria-selected="true"]{background:var(--ink);color:var(--surface);border-color:var(--ink)}
.view{min-height:0;display:grid;align-content:start}
.view[hidden]{display:none}
.wedge-img{display:grid;grid-template-columns:repeat(6,1fr);border:1px solid var(--rule);border-radius:4px;overflow:hidden}
.wedge-img div{aspect-ratio:1/1.25;background:var(--rule);transition:background .6s}
.wedge-lab{display:grid;grid-template-columns:repeat(6,1fr);font:10.5px/1.3 var(--font-mono);color:var(--muted);text-align:center;margin-top:5px}
.spec{width:100%;height:auto;display:block;overflow:visible;max-height:150px}
.spec text{font:10px var(--font-mono);fill:var(--muted)}
.spec .ax{stroke:var(--rule);stroke-width:1}
.spec .grid{stroke:var(--rule);stroke-width:1;stroke-dasharray:2 3}
.spec .area{fill:var(--accent);fill-opacity:.18}
.spec .line{fill:none;stroke:var(--accent);stroke-width:2;stroke-linejoin:round}
.spec .mean{stroke:var(--ink);stroke-width:1}
.spec .lab{fill:var(--ink-2)}
.circ path{fill:none;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke;stroke-width:1.8;stroke-dasharray:3 4}
.circ-fil{stroke:var(--heat);opacity:calc((var(--fil,0) - .15) * 1.1);animation:circflow .9s linear infinite}
.circ-hv{stroke:var(--accent);opacity:calc(var(--hv,0) * .95);animation:circflow .45s linear infinite}
@keyframes circflow{to{stroke-dashoffset:-14}}
.stage[data-lifted] .circ path{animation-play-state:paused}
@media (prefers-reduced-motion:reduce){.circ path{animation:none}}
.hs-btn[data-press="1"] .iso-top,.hs-btn[data-press="1"] .iso-shade{fill:var(--heat);fill-opacity:.45}
.hs-btn[data-press="1"] .iso-edge{stroke:var(--heat)!important}
.hs-btn[data-press="2"] .iso-top,.hs-btn[data-press="2"] .iso-shade{fill:var(--accent);fill-opacity:.45}
.hs-btn[data-press="2"] .iso-edge{stroke:var(--accent)!important}

.cord-back{fill:none;stroke:var(--anatomy-lo);stroke-width:1;vector-effect:non-scaling-stroke;stroke-linejoin:round}
.cord-front,.cord-lead{fill:none;stroke:var(--anatomy-mid);stroke-width:1.2;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}
.hs{display:grid;grid-template-columns:auto 1fr 1fr;gap:4px 6px;align-items:center;margin-top:8px;padding-top:8px;border-top:1px solid var(--rule)}
.hs-lab{font:500 11px/1.2 var(--font-mono);color:var(--muted);text-transform:uppercase;letter-spacing:.08em}
.hs-b{height:28px;border-radius:16px;border:1px solid var(--rule);background:var(--surface);color:var(--ink);font:500 12.5px/1 var(--font-body);cursor:pointer}
.hs-b b{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;margin-right:5px;font:600 10.5px/1 var(--font-mono);background:var(--rule);color:var(--ink)}
.hs-b[data-hs="prep"][aria-pressed="true"]{border-color:var(--heat);background:var(--heat-soft)}
.hs-b[data-hs="prep"][aria-pressed="true"] b{background:var(--heat);color:#fff}
.hs-b[data-hs="expose"][aria-pressed="true"]{border-color:var(--accent);background:var(--accent-soft)}
.hs-b[data-hs="expose"][aria-pressed="true"] b{background:var(--accent);color:var(--on-accent)}
.hs-state{grid-column:1/-1;font:500 11px/1.25 var(--font-mono);color:var(--ink-2);min-height:1.25em}
.schem{width:100%;height:auto;display:block;max-height:126px;color:var(--ink-2)}
@media (max-height:740px){.schem{max-height:104px}.hs-lab{display:none}.hs{grid-template-columns:1fr 1fr}}
.result{overflow:hidden}
@media (max-height:800px){.result .caption-quiet{display:none}}
.schem .box{fill:var(--bg);stroke:var(--ink-2);stroke-width:1}
.schem .box.hv{stroke:var(--accent)}.schem .box.fl{stroke:var(--heat)}
.schem .bt{font:600 9.5px var(--font-mono);fill:var(--ink);text-anchor:middle}
.schem .bs{font:500 9px var(--font-mono);fill:var(--muted);text-anchor:middle}
.schem .lab-s{font:500 9px var(--font-mono);fill:var(--ink-2);text-anchor:middle}
.schem .w{fill:none;stroke:var(--ink-2);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}
.schem .hvw{stroke:var(--accent)}.schem .flw{stroke:var(--heat)}.schem .flw[marker-end]{stroke-width:1;color:var(--heat)}
.schem .res{fill:none;stroke:var(--heat);stroke-width:1.4;stroke-linejoin:round}
.schem .node,.schem .pivot{fill:var(--ink-2)}
.schem .blade{stroke:var(--ink);stroke-width:2;stroke-linecap:round}
.schem .tube{fill:none;stroke:var(--ink-2);stroke-width:1.2}
.schem .fil-s{fill:none;stroke:var(--heat);stroke-width:1.4}
.schem .anode-s{stroke:var(--ink);stroke-width:3;stroke-linecap:round}
.schem .sdots circle{stroke:none}
`;

const controls = `
<div class="ctl"><label for="kv">kVp</label><input id="kv" type="range" min="40" max="150" step="1" value="80"><output data-out="kv">80 kV</output></div>
<div class="ctl"><label for="ma">mA</label><input id="ma" type="range" min="50" max="800" step="10" value="320"><output data-out="ma">320 mA</output></div>
<p class="note" data-note></p>`;

const result = `
<div class="tabs" role="tablist"><button type="button" role="tab" data-tab="circ" aria-selected="true">Circuits</button><button type="button" role="tab" data-tab="img" aria-selected="false">Image</button><button type="button" role="tab" data-tab="spec" aria-selected="false">Spectrum</button></div>
<div class="view" data-view="circ"><svg class="schem" viewBox="0 0 320 168" role="img" aria-label="Circuit diagram: the filament circuit (closed by stage 1, prep) and the high-voltage circuit (closed by stage 2, expose) both connect to the X-ray tube">
<rect class="box hv" x="12" y="10" width="64" height="32" rx="4"/><text x="44" y="23" class="bt">HV supply</text><text x="44" y="35" class="bs">kVp</text>
<rect class="box fl" x="12" y="124" width="64" height="32" rx="4"/><text x="44" y="137" class="bt">Filament</text><text x="44" y="149" class="bs">≈ 10 V</text>
<path class="w hvw" d="M76 26H96M118 26H292V88H246"/>
<path class="w hvw" d="M60 42V70"/>
<path class="w shared" d="M60 70H186V76"/>
<path class="w flw" d="M30 124V70H60"/>
<path class="w flw" d="M76 140H96M118 140H128M172 140H186V102"/>
<path class="res" d="M128 140l4 -6l6 12l6 -12l6 12l6 -12l6 12l6 -12l4 6"/><path class="w flw" d="M138 154L164 126" marker-end="url(#arrowS)"/>
<text x="150" y="162" class="lab-s">mA</text>
<circle class="node" cx="60" cy="70" r="2.4"/>
<circle class="pivot" cx="96" cy="26" r="2"/><circle class="pivot" cx="118" cy="26" r="2"/><line class="blade" data-sw="hv" x1="96" y1="26" x2="114" y2="14"/>
<circle class="pivot" cx="96" cy="140" r="2"/><circle class="pivot" cx="118" cy="140" r="2"/><line class="blade" data-sw="fil" x1="96" y1="140" x2="114" y2="128"/>
<text x="107" y="10" class="lab-s sw-hv">S2 · expose</text><text x="107" y="124" class="lab-s sw-fl">S1 · prep</text>
<circle class="tube" cx="212" cy="88" r="34"/>
<path class="fil-s" d="M186 76l5 3l-5 3l5 3l-5 3l5 3l-5 3l5 3l-5 3"/>
<path class="anode-s" d="M234 72L240 104"/><path class="w hvw" d="M240 88H246"/>
<g class="sdots"></g>
<text x="212" y="140" class="lab-s">tube</text>
<defs><marker id="arrowS" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 1L10 5L0 9Z" fill="currentColor"/></marker></defs>
</svg><p class="caption-quiet">Two separate circuits feed the tube. Stage 1 of the hand switch closes the filament circuit (mA); stage 2 closes the high-voltage circuit (kV).</p></div>
<div class="view" data-view="img" hidden><div class="wedge-img">${Array.from({ length: 6 }, () => "<div></div>").join("")}</div><div class="wedge-lab">${["Open", "2 mm", "4 mm", "6 mm", "8 mm", "10 mm"].map((t) => `<span>${t}</span>`).join("")}</div><p class="caption-quiet" data-img-note></p></div>
<div class="view" data-view="spec" hidden><svg class="spec" viewBox="0 0 330 170" role="img" aria-label="X-ray energy spectrum"></svg><p class="caption-quiet">Photon energies in the beam after filtering. The highest energy equals the kVp.</p></div>`;

const SCRIPT = `
const { X, STEPS } = DATA;
const Wd = X.world;
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const NS = "http://www.w3.org/2000/svg";

/* model */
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

/* effect layers */
const mk = (tag, parent, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const [a, v] of Object.entries(attrs)) el.setAttribute(a, v); parent.appendChild(el); return el; };
const proj = (p) => [X.O[0] + p[0] * X.ex[0] + p[1] * X.ey[0] + p[2] * X.ez[0], X.O[1] + p[0] * X.ex[1] + p[1] * X.ey[1] + p[2] * X.ez[1]];
const cloud = Array.from({ length: 22 }, () => ({ el: mk("circle", $(".cloud"), { r: .75 }), a: Math.random()*6.28, r: Math.random(), w: .6 + Math.random()*1.6 }));
const electrons = Array.from({ length: 26 }, (_, i) => ({ el: mk("circle", $(".electrons"), { r: .8 }), u: i / 26, j: Math.random() - .5 }));
const photons = Array.from({ length: 70 }, () => ({ el: mk("line", $(".photons")), live: false }));
const anodeFace = $(".anode-face"), rotorG = $(".rotor");
const ribHost = rotorG && rotorG.querySelector(".iso-solid");
if (ribHost){ const faded = ribHost.querySelectorAll(":scope > g"); if (faded.length){ const holder = document.createElementNS(NS, "g"); holder.setAttribute("data-ribs", ""); faded[0].before(holder); faded.forEach((n) => n.remove()); holder.innerHTML = X.rotorFrames[0]; } }
const fils = $$(".filament");
const F3 = [Wd.FX, 0, Wd.FZ];
function spawnPhoton(p, beam){
  let d, len, through = false;
  if (Math.random() < .55){
    let v; do { v = [Math.random()*2-1, Math.random()*2-1, Math.random()*2-1]; } while (Math.hypot(...v) > 1 || Math.hypot(...v) < .2);
    const n = Math.hypot(...v); d = v.map((c) => c / n);
    if (d[0] > -0.08 && d[2] > -0.2) d[0] = -Math.abs(d[0]) - .3;
  } else {
    const h = beam > .5 ? Wd.APERTURE : Wd.APERTURE * 1.6;
    const tx = Wd.FX + (Math.random()*2-1) * h, ty = (Math.random()*2-1) * h;
    const v = [tx - F3[0], ty, Wd.COLLZ0 - F3[2]]; const n = Math.hypot(...v); d = v.map((c) => c / n);
    through = Math.abs(tx - Wd.FX) <= Wd.APERTURE && Math.abs(ty) <= Wd.APERTURE && beam > .5;
  }
  if (through) len = (Wd.DET_Z - F3[2]) / d[2];
  else {
    const oz = F3[2] - Wd.ZA, a = d[1]*d[1] + d[2]*d[2], b = 2*oz*d[2], c = oz*oz - Wd.LINING*Wd.LINING;
    len = (-b + Math.sqrt(b*b - 4*a*c)) / (2*a);
    if (d[2] < -.85 && Math.abs(d[0]) < .25) len = (Wd.COLLZ1 - F3[2]) / d[2];
    if (Math.abs(d[0]) > 1e-6) len = Math.min(len, ((d[0] > 0 ? 123 : -123) - F3[0]) / d[0]);
  }
  Object.assign(p, { d, len, t: 0, live: true, speed: 95 + Math.random()*20 });
}

/* result views */
const cells = $$(".wedge-img div"), imgNote = $("[data-img-note]");
function renderImage(on){
  cells.forEach((c, i) => { c.style.background = on ? "hsl(220 6% " + (8 + 84 * (1 - Math.pow(M.steps[i], .55))).toFixed(0) + "%)" : ""; });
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

/* captions: the numbers live in words */
const pct = (n) => n < 1 ? n.toFixed(1) : Math.round(n);
function caption(i){
  const base = STEPS[i].body;
  if (i === 3) return base + " At " + tech.kv + " kVp they arrive at about " + Math.round(M.beta * 100) + " % of the speed of light.";
  if (i === 4) return "The electrons slam into the tungsten focal track. Almost all of their energy becomes heat, which is why the track glows; at " + tech.kv + " kVp only about " + pct(M.eff * 100) + " % becomes X-rays. " + (tech.kv > 69.5 ? "Above tungsten's 69.5 keV K-edge, sharp characteristic lines join the bremsstrahlung." : "Below tungsten's 69.5 keV K-edge the beam is bremsstrahlung only.");
  return base;
}

/* controls */
const kv = $("#kv"), ma = $("#ma"), note = $("[data-note]");
const dispKV = $('[data-disp="kV"] text'), dispMA = $('[data-disp="mA"] text'), dispMS = $('[data-disp="ms"] text');
function readTech(){
  tech.kv = +kv.value;
  if (tech.focus === "small" && +ma.value > 300) ma.value = 300;
  tech.ma = +ma.value;
  $('[data-out="kv"]').textContent = tech.kv + " kV"; $('[data-out="ma"]').textContent = tech.ma + " mA";
  note.textContent = tech.focus === "small" ? "The small spot gives sharper detail but takes at most about 300 mA, because the heat lands on a smaller area." : "Higher kVp makes faster electrons and more penetrating X-rays; more mA sends more electrons.";
  dispKV.textContent = String(tech.kv).padStart(3, "0"); dispMA.textContent = String(tech.ma).padStart(3, "0").slice(-3); dispMS.textContent = "100";
  fils.forEach((f) => f.style.opacity = f.dataset.fil === tech.focus ? 1 : .35);
  M = model(); drawSpectrum();
  if (window.sim){ if (sim.step === 6) renderImage(true); sim.refresh(); }
}
[kv, ma].forEach((el) => el.addEventListener("input", readTech));
$$("[data-focus]").forEach((b) => b.addEventListener("click", () => { tech.focus = b.dataset.focus; $$("[data-focus]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); readTech(); }));
readTech();

/* hand switch: stage 1 = prep (filament circuit + rotor), stage 2 = expose (high-voltage circuit) */
const hsBox = document.createElement("div");
hsBox.className = "hs"; hsBox.setAttribute("role", "group"); hsBox.setAttribute("aria-label", "Exposure hand switch");
hsBox.innerHTML = '<span class="hs-lab">Hand<br>switch</span><button type="button" class="hs-b" data-hs="prep" aria-pressed="false"><b>1</b>Prep</button><button type="button" class="hs-b" data-hs="expose" aria-pressed="false"><b>2</b>Expose</button><span class="hs-state" data-hs-state>Standby: both circuits open</span>';
$(".transport").after(hsBox);
let hsTimers = [];
const hsClear = () => { hsTimers.forEach(clearTimeout); hsTimers = []; };
$('[data-hs="prep"]').addEventListener("click", () => { hsClear(); sim.setStep(1, true); hsTimers.push(setTimeout(() => sim.setStep(2, true), 2600)); });
let pendingExpose = false;
$('[data-hs="expose"]').addEventListener("click", () => {
  hsClear();
  if (sim.step >= 2 && sim.cur.spin > .9){ sim.setStep(3, true); sim.play(); return; }
  pendingExpose = true;
  if (sim.step < 1) sim.setStep(1, true);
  if (sim.step < 2) hsTimers.push(setTimeout(() => sim.setStep(2, true), 2000));
  sim.kick();
});
$('[data-hs="prep"]').addEventListener("click", () => { pendingExpose = false; }, true);
["#back", "#next", "#play"].forEach((sel) => $(sel).addEventListener("click", () => { pendingExpose = false; hsClear(); }, true));
$$("[data-step]").forEach((b) => b.addEventListener("click", () => { pendingExpose = false; hsClear(); }, true));
const hsState = $("[data-hs-state]");
function drawHandSwitch(api){
  const st = api.step, cur = api.cur;
  if (pendingExpose && st === 2 && cur.spin > .9){ pendingExpose = false; sim.setStep(3, true); sim.play(); }
  const text = st === 0 ? "Standby: both circuits open" : st < 3 ? (pendingExpose ? "Expose pressed: waiting for the anode to reach speed" : cur.spin > .9 ? "Stage 1 held: ready to expose" : "Stage 1 (prep): filament circuit closed") : "Stage 2 (expose): high-voltage circuit closed";
  if (hsState.textContent !== text) hsState.textContent = text;
  $('[data-hs="prep"]').setAttribute("aria-pressed", String(st >= 1));
  $('[data-hs="expose"]').setAttribute("aria-pressed", String(st >= 3));
}

/* schematic: two loops, each with its own switch and current */
const SW = { fil: { el: $('.blade[data-sw="fil"]'), y: 140 }, hv: { el: $('.blade[data-sw="hv"]'), y: 26 } };
const LOOP = {
  fil: [[76,140],[96,140],[118,140],[186,140],[186,102],[186,76],[186,70],[60,70],[30,70],[30,124],[30,140],[76,140]],
  hv: [[76,26],[96,26],[118,26],[292,26],[292,88],[246,88],[240,88]],
  hvRet: [[186,76],[186,70],[60,70],[60,42]],
};
const pathLen = (pts) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const pointAt = (pts, d) => { for (let i = 1; i < pts.length; i++){ const L = Math.hypot(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]); if (d <= L){ const t = d / L; return [pts[i-1][0] + (pts[i][0] - pts[i-1][0]) * t, pts[i-1][1] + (pts[i][1] - pts[i-1][1]) * t]; } d -= L; } return pts[pts.length - 1]; };
const sdG = $(".sdots");
const sdots = { fil: Array.from({ length: 10 }, (_, i) => ({ el: mk("circle", sdG, { r: 2.1, fill: "var(--heat)" }), u: i / 10 })), hv: Array.from({ length: 8 }, (_, i) => ({ el: mk("circle", sdG, { r: 2.1, fill: "var(--accent)" }), u: i / 8 })), hvRet: Array.from({ length: 4 }, (_, i) => ({ el: mk("circle", sdG, { r: 2.1, fill: "var(--accent)" }), u: i / 4 })), e: Array.from({ length: 4 }, (_, i) => ({ el: mk("circle", sdG, { r: 1.8, fill: "var(--e)" }), u: i / 4 })) };
function drawSchematic(dt, api){
  const filOn = api.cur.fil > .5, hvOn = api.step >= 3;
  for (const [k2, on] of [["fil", filOn], ["hv", hvOn]]){ const s2 = SW[k2]; s2.el.setAttribute("x2", on ? 118 : 114); s2.el.setAttribute("y2", on ? s2.y : s2.y - 12); }
  const move = (list, pts, on, speed) => { const L = pathLen(pts); list.forEach((d) => { if (on) d.u = (d.u + dt * speed / L) % 1; const p = pointAt(pts, d.u * L); d.el.setAttribute("cx", p[0].toFixed(1)); d.el.setAttribute("cy", p[1].toFixed(1)); d.el.setAttribute("opacity", on ? .95 : 0); }); };
  move(sdots.fil, LOOP.fil, filOn, 60);
  move(sdots.hv, LOOP.hv, hvOn, 70);
  move(sdots.hvRet, LOOP.hvRet.slice().reverse(), hvOn, 70);
  move(sdots.e, [[192,88],[234,88]], hvOn, 90);
}

/* frame effects */
let rot = 0, photonClock = 0;
const hsBtn = $(".hs-btn");

/* hand switch: drag it around; the coiled cord to the console stretches and bends */
const hsMove = $(".hs-move"), hsShadow = $(".hs-shadow"), cordBack = $(".cord-back"), cordFront = $(".cord-front"), cordLead = $(".cord-lead");
const hsOff = [0, 0];
const VW = DATA.VIEW;
const sub = (a, b) => a.map((v, i) => v - b[i]), addv = (a, b) => a.map((v, i) => v + b[i]), mul = (a, k2) => a.map((v) => v * k2);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };
const pstr = (pts) => pts.map((p, i) => (i ? "L" : "M") + proj(p).map((v) => v.toFixed(1)).join(" ")).join("");
function drawCord(){
  const H = X.HS;
  const A = [H.x + hsOff[0], H.y, H.base + hsOff[1]];
  const A2 = addv(A, [0, 0, -7]);
  const B = H.port, B2 = addv(B, [-7, 0, 0]);
  const dist = Math.hypot(...sub(B2, A2));
  const sag = Math.max(6, 46 - dist * .18);
  const P1 = addv(A2, [0, 0, -sag]), P2 = addv(B2, [-sag * .6, 0, -sag * .2]);
  const bez = (t) => { const u = 1 - t; return [0, 1, 2].map((i) => u * u * u * A2[i] + 3 * u * u * t * P1[i] + 3 * u * t * t * P2[i] + t * t * t * B2[i]); };
  const N = 220, turns = 16, r = 2.4;
  const back = [], front = [];
  let run = [], side = null;
  for (let i = 0; i <= N; i++){
    const t = i / N, c = bez(t), tan = norm(sub(bez(Math.min(1, t + .004)), bez(Math.max(0, t - .004))));
    const n1 = norm(cross(tan, Math.abs(tan[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), n2 = cross(tan, n1);
    const th = t * turns * Math.PI * 2, rad = addv(mul(n1, Math.cos(th)), mul(n2, Math.sin(th)));
    const env = Math.min(1, t / .04, (1 - t) / .04);
    const p = addv(c, mul(rad, r * env));
    const f = dot(rad, VW) >= 0;
    if (side === null) side = f;
    if (f !== side){ run.push(p); (side ? front : back).push(run); run = [p]; side = f; }
    else run.push(p);
  }
  (side ? front : back).push(run);
  cordBack.setAttribute("d", back.map(pstr).join(""));
  cordFront.setAttribute("d", front.map(pstr).join(""));
  cordLead.setAttribute("d", pstr([A, A2]) + pstr([B2, B]));
  const sv = addv(mul(X.ex, hsOff[0]), mul(X.ez, hsOff[1])), shx = mul(X.ex, hsOff[0]);
  hsMove.setAttribute("transform", "translate(" + sv[0].toFixed(2) + " " + sv[1].toFixed(2) + ")");
  hsShadow.setAttribute("transform", "translate(" + shx[0].toFixed(2) + " " + shx[1].toFixed(2) + ")");
}
drawCord();
let hsDrag = null, hsDragged = false;
hsMove.style.cursor = "grab";
hsMove.addEventListener("pointerdown", (e) => {
  e.preventDefault();
  hsDrag = { x: e.clientX, y: e.clientY, from: [...hsOff] }; hsDragged = false;
  hsMove.setPointerCapture?.(e.pointerId); hsMove.style.cursor = "grabbing";
});
hsMove.addEventListener("pointermove", (e) => {
  if (!hsDrag) return;
  const m = $(".stage svg").getScreenCTM(), sc = Math.hypot(m.a, m.b);
  const dx = (e.clientX - hsDrag.x) / sc, dy = (e.clientY - hsDrag.y) / sc;
  if (Math.hypot(dx, dy) > 1.5) hsDragged = true;
  const det = X.ex[0] * X.ez[1] - X.ez[0] * X.ex[1];
  const wx = (dx * X.ez[1] - X.ez[0] * dy) / det, wz = (X.ex[0] * dy - dx * X.ex[1]) / det;
  hsOff[0] = Math.max(-24, Math.min(120, hsDrag.from[0] + wx));
  hsOff[1] = Math.max(-46, Math.min(70, hsDrag.from[1] + wz));
  drawCord();
});
const hsEnd = () => { if (hsDrag){ hsDrag = null; hsMove.style.cursor = "grab"; } };
hsMove.addEventListener("pointerup", hsEnd); hsMove.addEventListener("pointercancel", hsEnd);
hsMove.addEventListener("click", (e) => { if (hsDragged){ e.stopPropagation(); e.preventDefault(); hsDragged = false; } }, true);
function onFrame(dt, calm, api){
  const cur = api.cur;
  const sink = cur.press * X.HS.travel;
  hsBtn.setAttribute("transform", "translate(" + (-X.ez[0] * sink).toFixed(2) + " " + (-X.ez[1] * sink).toFixed(2) + ")");
  const pr = cur.press > 1.5 ? "2" : cur.press > .5 ? "1" : "0";
  if (hsBtn.getAttribute("data-press") !== pr) hsBtn.setAttribute("data-press", pr);
  drawHandSwitch(api);
  drawSchematic(calm ? 0 : dt, api);
  api.stage.toggleAttribute("data-spin", cur.spin > .05);
  api.stage.toggleAttribute("data-hv", api.step >= 3);
  rot += dt * cur.spin * (calm ? 0 : 2.4);
  const fA = Math.floor(((rot / (Math.PI/4)) % 1) * 12) % 12;
  if (anodeFace && anodeFace.dataset.f != fA){ anodeFace.innerHTML = X.anodeFrames[fA]; anodeFace.dataset.f = fA; }
  const fR = Math.floor(((rot / (Math.PI/12)) % 1) * 12) % 12;
  const rib = rotorG && rotorG.querySelector("[data-ribs]");
  if (rib && rotorG.dataset.f != fR){ rib.innerHTML = X.rotorFrames[fR]; rotorG.dataset.f = fR; }
  const [fx, fy] = X.filament, [sx, sy] = X.spot;
  cloud.forEach((c) => { c.a += dt * c.w * 2; const rr = (2.2 + c.r * 3.2) * cur.fil; c.el.setAttribute("cx", (fx + Math.cos(c.a) * rr).toFixed(2)); c.el.setAttribute("cy", (fy + Math.sin(c.a * 1.3) * rr * .8).toFixed(2)); c.el.setAttribute("opacity", (Math.max(0, cur.fil - .3) * (1 - cur.hv * .6)).toFixed(2)); });
  const speed = calm ? 0 : .55 + .5 * (tech.kv / 150);
  electrons.forEach((e) => { e.u = (e.u + dt * speed) % 1; const u = e.u * e.u, spread = (1 - e.u) * 2.4 * e.j; e.el.setAttribute("cx", (fx + (sx - fx) * u).toFixed(2)); e.el.setAttribute("cy", (fy + (sy - fy) * u + spread).toFixed(2)); e.el.setAttribute("opacity", (cur.hv * Math.min(1, tech.ma / 300 + .3)).toFixed(2)); });
  photonClock += dt * cur.emit * (calm ? 0 : 1) * (14 + tech.ma / 25);
  for (const p of photons){
    if (!p.live){ if (photonClock >= 1){ photonClock -= 1; spawnPhoton(p, cur.beam); } else { p.el.setAttribute("opacity", 0); continue; } }
    p.t += dt * p.speed;
    if (p.t > p.len + 6){ p.live = false; p.el.setAttribute("opacity", 0); continue; }
    const t1 = Math.min(p.t, p.len), t0 = Math.max(0, Math.min(p.t - 6, p.len));
    const a = proj([F3[0] + p.d[0]*t0, p.d[1]*t0, F3[2] + p.d[2]*t0]), b = proj([F3[0] + p.d[0]*t1, p.d[1]*t1, F3[2] + p.d[2]*t1]);
    p.el.setAttribute("x1", a[0].toFixed(1)); p.el.setAttribute("y1", a[1].toFixed(1)); p.el.setAttribute("x2", b[0].toFixed(1)); p.el.setAttribute("y2", b[1].toFixed(1));
    p.el.setAttribute("opacity", (cur.emit * .95).toFixed(2));
  }
  fils.forEach((f) => f.style.setProperty("--f", f.dataset.fil === tech.focus ? cur.fil : cur.fil * .2));
}

const sim = window.sim = SimEngine({
  data: DATA,
  channels: { fil: .15, spin: 0, hv: 0, hot: 0, emit: 0, beam: 0, img: 0, press: 0 },
  targets: [
    { fil: .15, spin: 0, hv: 0, hot: 0, emit: 0, beam: 0, img: 0 },
    { fil: 1, spin: 0, hv: 0, hot: 0, emit: 0, beam: 0, img: 0 },
    { fil: 1, spin: 1, hv: 0, hot: 0, emit: 0, beam: 0, img: 0 },
    { fil: 1, spin: 1, hv: 1, hot: .25, emit: 0, beam: 0, img: 0 },
    { fil: 1, spin: 1, hv: 1, hot: 1, emit: 1, beam: 0, img: 0 },
    { fil: 1, spin: 1, hv: 1, hot: 1, emit: 1, beam: 1, img: 0 },
    { fil: 1, spin: 1, hv: 1, hot: 1, emit: 1, beam: 1, img: 1 },
  ].map((t, i) => ({ ...t, press: [0, 1, 1, 2, 2, 2, 2][i] })),
  taus: { spin: .9, hot: (c, t) => (t < c ? 1.8 : .35), press: .09 },
  caption,
  onStep: (i) => renderImage(i === 6),
  onFrame,
  readout: (api) => STEPS[api.step].title.toLowerCase() + " · " + tech.kv + " kVp",
  offset: (id) => (id === "handswitch" ? [hsOff[0], 0, hsOff[1]] : null),
  busy: (api) => api.cur.spin > .01 || api.cur.emit > .01 || api.cur.fil > .5 || api.cur.press > .01 || pendingExpose,
});
`;

const html = pageHtml({
  title: "X-Ray Tube Anatomy",
  eyebrow: "Diagnostic radiography · tube anatomy",
  lede: "A hospital rotating-anode X-ray tube, cut in half. Press Play to follow one exposure, or click any part to pull it out and turn it in 3D. Motion is slowed and not to scale.",
  figLabel: "Rotating-anode tube · half section",
  svg,
  parts: PARTS,
  steps: STEPS_TEXT,
  controls,
  controlsTitle: "Technique",
  controlsNote: "set on the console",
  result,
  resultTitle: "Result",
  resultNote: "what the detector sees",
  css: CSS,
  kitCss: k.ISO_CSS,
  data: { X, PARTS, STEPS: STEPS_TEXT, ACTS, W: WIDTH, H: HEIGHT, MODELS: models(), K: G.scaleOf(P), VIEW: G.viewOf(P), processName: "Exposure" },
  script: SCRIPT,
});
writeFileSync("xray-tube.html", html);
writeFileSync("xray-tube-standalone.html", standalone(html));
console.log("wrote xray-tube.html", (html.length / 1024).toFixed(0) + " KB");
