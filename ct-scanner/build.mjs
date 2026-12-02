// Created by Jamie Farshadi (jamie.farshadi@nhs.net)
// Builds the CT scanner simulator: node build.mjs → ct-scanner.html (Artifact body) + ct-scanner-standalone.html
import { readFileSync, writeFileSync } from "node:fs";
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { pageHtml, standalone } from "./engine/page.mjs";
import { build, extras, models, P, WIDTH, HEIGHT } from "./geometry.mjs";
import { PARTS, STEPS_TEXT, ACTS } from "./content.mjs";
import * as PATM from "./patient.mjs";

const src = (f) => readFileSync(new URL("./src/" + f, import.meta.url), "utf8");
const X = extras();
const PAT = { TORSO: PATM.TORSO, HEAD: PATM.HEAD, NECK: PATM.NECK, LEGS: PATM.LEGS, ARMS: PATM.ARMS, FEET: PATM.FEET, SCAN: PATM.SCAN, SCOUT: PATM.SCOUT };
const WORKER_SRC = `const DATA = ${JSON.stringify({ PAT, X: { world: X.world } })};\n${src("model.js")}\n${src("worker.js")}`;

const overlays = `
<div class="console" aria-label="Scanner console">
  <div class="con-head"><span class="con-dot"></span><span data-con-title>Console</span><span class="con-tag">console</span></div>
  <div class="con-tabs" hidden></div>
  <div class="con-view"><canvas class="con-cv" role="img" aria-label="The scanner's screen for this step"></canvas></div>
  <p class="con-note" data-con-note></p>
</div>
<div class="inset" aria-hidden="true">
  <svg viewBox="0 0 200 200"></svg>
  <span class="inset-cap">end-on, from the feet</span>
</div>`;

const svg = build().replace(/<\/svg>$/, "</svg>") + overlays;

const CSS = `
:root{--rail:clamp(300px,25vw,370px);--laser:#e5484d}
.cs.cut-shell{fill:var(--anatomy-face)}
.cf.ghostcover{fill-opacity:.05;stroke-opacity:.05}
.cf.ghostcover+.iso-line{opacity:.45}
.cs.ghostcover{fill-opacity:.12}
.cf.ghostdrum{fill-opacity:.08;stroke-opacity:.08}
.cf.ghostdrum+.iso-line{opacity:.35}
.cf.alt{filter:brightness(.96)}
.beam .core{stroke:none}
.beam .pen{fill:var(--accent);stroke:none}
.beam .edge{fill:none;stroke:var(--accent);stroke-width:1.2;opacity:.5;vector-effect:non-scaling-stroke}
.helix .hx{fill:var(--accent);fill-opacity:.2;stroke:none}
.lasers .laser{fill:none;stroke:var(--laser);stroke-width:1.3;opacity:var(--las,0);vector-effect:non-scaling-stroke;filter:drop-shadow(0 0 1.5px var(--laser))}
.laser-beam{fill:none;stroke:var(--laser);stroke-width:1;opacity:.45;vector-effect:non-scaling-stroke}.laser-dot{fill:var(--laser)}
.plane-fill{fill:var(--accent);fill-opacity:.32}
.plane-line{fill:none;stroke:var(--accent);stroke-width:1.2;vector-effect:non-scaling-stroke}
.slices .sl-frame{fill:#000;fill-opacity:.07;stroke:none}
.slices .sl-edge{fill:none;stroke:var(--accent);stroke-width:.8;opacity:.7;vector-effect:non-scaling-stroke}
.stage[data-slices] .part[data-part="patient"]{opacity:.3}
.stage[data-slices] .part[data-part="patient"] .iso-line{stroke:var(--anatomy-mid)}
/* console: a dark scanner screen in both themes */
.console{position:absolute;z-index:2;left:12px;top:30px;width:clamp(230px,31%,350px);height:clamp(230px,52%,350px);display:flex;flex-direction:column;background:#0e1014;color:#e9e9ec;border:1px solid #2a2d34;border-radius:6px;box-shadow:0 14px 30px -18px #000a;padding:8px 10px 8px;transition:left .5s,right .5s}
.stage[data-st="7"] .console,.stage[data-st="8"] .console{left:calc(100% - 12px - clamp(230px,31%,350px))}
.con-head{display:flex;align-items:center;gap:7px;font:600 12px/1 var(--font-display);letter-spacing:.01em}
.con-head .con-tag{margin-left:auto;font:500 9.5px/1 var(--font-mono);letter-spacing:.12em;text-transform:uppercase;color:#7c8090}
.con-dot{width:7px;height:7px;border-radius:50%;background:#7fd4a8;box-shadow:0 0 6px #7fd4a8}
.con-view{position:relative;flex:1 1 0;min-height:0;margin-top:6px}.con-cv{position:absolute;inset:0;width:100%;height:100%;display:block}
.con-note{margin:6px 0 0;font-size:11px;line-height:1.35;color:#a7aab4;min-height:2.7em}
.con-tabs{display:flex;flex-wrap:wrap;gap:4px;margin-top:7px}
.con-tabs[hidden]{display:none}
.con-tabs button{font:500 10.5px/1 var(--font-mono);padding:5px 7px;border-radius:4px;border:1px solid #343844;background:transparent;color:#c4c7d0;cursor:pointer}
.con-tabs button[aria-pressed="true"]{background:#a59cff;border-color:#a59cff;color:#0e1014}
.inset{position:absolute;z-index:2;right:14px;bottom:28px;width:clamp(120px,17%,176px);pointer-events:none;transition:opacity .4s}
.stage[data-st="6"] .inset,.stage[data-st="7"] .inset,.stage[data-st="8"] .inset{opacity:0}
.inset svg{width:100%;height:auto;display:block;overflow:visible}
.inset-cap{display:block;text-align:center;font:500 9.5px/1.2 var(--font-mono);letter-spacing:.06em;color:var(--muted);margin-top:2px}
.i-cover{fill:var(--surface);stroke:var(--anatomy-mid);stroke-width:1}
.i-drum{fill:none;stroke:var(--anatomy-lo);stroke-width:.8;stroke-dasharray:2 2}
.i-bore{fill:var(--anatomy-shade-0);stroke:var(--anatomy-mid);stroke-width:1}
.i-table{fill:var(--anatomy-lo)}
.i-fan{fill:var(--accent);stroke:none}
.i-det{fill:none;stroke:var(--ink);stroke-width:3.2;stroke-linecap:butt}
.i-tube{fill:var(--surface);stroke:var(--ink);stroke-width:1}
.i-spot{fill:var(--heat)}
.i-las line{stroke:var(--laser);stroke-width:1}
/* rail */
.ctl{margin:4px 0;grid-template-columns:66px minmax(0,1fr) 62px}
.seg button{height:25px;font-size:11.5px}
.dose{display:grid;gap:5px}
.drow{display:grid;grid-template-columns:66px minmax(0,1fr) 96px;align-items:center;gap:8px;font:500 11.5px/1 var(--font-mono);color:var(--ink-2)}
.drow b{font-weight:500;color:var(--ink);text-align:right;font-variant-numeric:tabular-nums}
.dbar{height:7px;border-radius:4px;background:var(--rule);overflow:hidden}
.dbar i{display:block;height:100%;width:0;background:var(--accent);border-radius:4px;transition:width .3s}
.split{display:flex;height:9px;border-radius:3px;overflow:hidden;margin-top:4px;gap:1px}
.split i{display:block;flex:1 1 0;transition:flex-grow .3s}
.split i[data-seg="used"]{background:var(--accent)}
.split i[data-seg="pen"]{background:#e5484d}
.split i[data-seg="over"]{background:var(--heat)}
.dose .caption-quiet{margin:0}
@media (max-height:760px){.console{height:clamp(210px,50%,330px)}.con-note{display:none}}
@media (max-width:900px){.corner.br{display:none}.figure-card{height:auto!important}.stage{padding-top:26px}.stage>svg{position:relative!important;left:0!important;top:0!important;width:100%!important;height:auto!important;aspect-ratio:960/620}.console{position:relative;left:auto!important;top:auto;width:auto;height:330px;margin:6px 8px 8px}.inset{display:none}}
`;

const controls = `
<div class="ctl"><span class="lab">kV</span><div class="seg" role="group" aria-label="Tube voltage">${[80, 100, 120, 140].map((v) => `<button type="button" data-kv="${v}" aria-pressed="${v === 120}">${v}</button>`).join("")}</div></div>
<div class="ctl"><span class="lab">Rotation</span><div class="seg" role="group" aria-label="Rotation time">${[0.33, 0.5, 1].map((v) => `<button type="button" data-rot="${v}" aria-pressed="${v === 0.5}">${v} s</button>`).join("")}</div></div>
<div class="ctl"><span class="lab">Beam</span><div class="seg" role="group" aria-label="Beam collimation">${[[10, 16], [20, 32], [40, 64]].map(([v, r]) => `<button type="button" data-coll="${v}" aria-pressed="${v === 40}" title="${r} rows × 0.625 mm">${v} mm</button>`).join("")}</div></div>
<div class="ctl"><label for="pitch">Pitch</label><input id="pitch" type="range" min="0.5" max="1.5" step="0.05" value="1"><output data-out="pitch">1.00</output></div>
<div class="ctl"><label for="ma">mA</label><input id="ma" type="range" min="50" max="400" step="10" value="200"><output data-out="ma">200 mA</output></div>
<div class="ctl"><span class="lab">Smart mA</span><div class="seg" role="group" aria-label="Tube current modulation"><button type="button" data-smart="on" aria-pressed="true">On</button><button type="button" data-smart="off" aria-pressed="false">Off</button></div></div>`;

const result = `
<div class="dose">
  <div class="drow"><span>CTDIvol</span><div class="dbar"><i data-bar="ctdi"></i></div><b data-dose="ctdi"></b></div>
  <div class="drow"><span>DLP</span><div class="dbar"><i data-bar="dlp"></i></div><b data-dose="dlp"></b></div>
  <div class="drow"><span>Scan time</span><div class="dbar"><i data-bar="time"></i></div><b data-dose="time"></b></div>
  <div class="split" aria-hidden="true"><i data-seg="used"></i><i data-seg="pen"></i><i data-seg="over"></i></div>
  <p class="caption-quiet" data-dose="split"></p>
  <p class="caption-quiet" data-dose="note"></p>
</div>`;

const SCRIPT = [`const WORKER_SRC = ${JSON.stringify(WORKER_SRC)};`, src("model.js"), src("figure.js"), src("console.js"), src("inset.js"), src("main.js")].join("\n");

const AUTHOR = { name: "Jamie Farshadi", email: "jamie.farshadi@nhs.net" };
const html = pageHtml({
  author: AUTHOR,
  title: "CT Scanner Anatomy",
  eyebrow: "Computed tomography · helical multislice scanner",
  lede: "A CT gantry cut open with its near half see-through. Press Play to follow one chest–abdomen–pelvis scan from set-up to 3D images, or click any part to pull it out and turn it in 3D. Motion is slowed or speeded up so it can be followed.",
  figLabel: "Third-generation CT · half section",
  svg,
  parts: PARTS,
  steps: STEPS_TEXT,
  controls,
  controlsTitle: "Technique",
  controlsNote: "set on the console",
  result,
  resultTitle: "Dose",
  resultNote: "illustrative model",
  css: CSS,
  kitCss: k.ISO_CSS,
  data: { X, PAT, PARTS, STEPS: STEPS_TEXT, ACTS, W: WIDTH, H: HEIGHT, MODELS: models(), K: G.scaleOf(P), VIEW: G.viewOf(P), processName: "Scan" },
  script: SCRIPT,
});
writeFileSync(new URL("./ct-scanner.html", import.meta.url), html);
writeFileSync(new URL("./ct-scanner-standalone.html", import.meta.url), standalone(html));
console.log("wrote ct-scanner.html", (html.length / 1024).toFixed(0) + " KB");
