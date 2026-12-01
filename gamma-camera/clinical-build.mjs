// Clinical mode assembly: figure, console overlay, controls, end-on view. Imported by build.mjs.
import * as G from "./kit/lathe.mjs";
import { modeHtml } from "./engine/page.mjs";
import { CLIN_CSS } from "./styles.mjs";
import * as CG from "./clinical-geo.mjs";
import { CLIN_PARTS, CLIN_STEPS } from "./content-clinical.mjs";

const DEFS = `<defs><radialGradient id="g-flash-c"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#9fd0ff"/><stop offset="1" stop-color="#4a90ff" stop-opacity="0"/></radialGradient></defs>`;
export const LEDE = "A dual-head SPECT camera, gantry cut open. Press Play to follow a Tc-99m thyroid scan from injection to planar and SPECT images, or click any part. Tracer is drawn as if seen through the skin; time is sped up.";
const ACTS = { syringe: 0, patient: 1, thyroid: 1, salivary: 1, couch: 2, pallet: 2, heads: 3, collimators: 3, rotor: 5, gantry: 5, drive: 5 };

const overlay = `<div class="console" aria-label="Acquisition console">
  <div class="c-head"><i></i><b data-c-title>Patient injected</b><span>CONSOLE</span></div>
  <div class="c-tabs" role="group" aria-label="Image views"><button type="button" data-ctab="planar" aria-pressed="true">Planar</button><button type="button" data-ctab="spect" aria-pressed="false">SPECT</button><button type="button" data-ctab="slices" aria-pressed="false">Slices</button></div>
  <div class="c-pane" data-cpane="planar"><div class="c-img"><canvas class="c-planar" width="64" height="64"></canvas><span class="m-r">R</span><span class="m-l">L</span><span class="m-t">ANT</span></div></div>
  <div class="c-pane" data-cpane="spect" hidden><div class="c-two"><div class="c-img sm"><canvas class="c-proj" width="64" height="64"></canvas><span class="m-t">VIEW</span></div><div class="c-img sm sino"><canvas class="c-sino" width="64" height="120"></canvas><span class="m-t">SINOGRAM</span></div></div></div>
  <div class="c-pane" data-cpane="slices" hidden><div class="c-two"><div class="c-img sm"><canvas class="c-tra" width="64" height="64"></canvas><span class="m-r">R</span><span class="m-l">L</span><span class="m-t">TRANSVERSE</span></div><div class="c-img sm"><canvas class="c-cor" width="64" height="64"></canvas><span class="m-r">R</span><span class="m-l">L</span><span class="m-t">CORONAL</span></div></div></div>
  <p class="c-note" data-c-note></p>
</div>`;

const controls = `
<div class="ctl"><span class="lab">Distance</span><div class="seg" role="group" aria-label="Collimator to neck distance for the planar view"><button type="button" data-dist="20" aria-pressed="true">≈ 2 cm</button><button type="button" data-dist="100" aria-pressed="false">10 cm</button><button type="button" data-dist="200" aria-pressed="false">20 cm</button></div></div>
<div class="ctl"><span class="lab">Counts</span><div class="seg" role="group" aria-label="Counts in the planar image"><button type="button" data-cnt="30000" aria-pressed="false">30 k</button><button type="button" data-cnt="150000" aria-pressed="true">150 k</button><button type="button" data-cnt="600000" aria-pressed="false">600 k</button></div></div>
<div class="ctl"><span class="lab">Views</span><div class="seg" role="group" aria-label="Number of SPECT views"><button type="button" data-views="32" aria-pressed="false">32</button><button type="button" data-views="64" aria-pressed="false">64</button><button type="button" data-views="120" aria-pressed="true">120</button></div></div>
<p class="note">Distance and counts change the planar image; views change the SPECT slices.</p>`;

const S = 0.24; // end-on view scale (px per mm)
const neck = `<ellipse class="eo-neck" cx="0" cy="${13}" rx="58" ry="75"/>`;
const result = `<svg class="endon" viewBox="-380 -300 760 600" role="img" aria-label="End-on view from the feet: the neck, the two heads and the angles they have covered">
<g transform="scale(1)">
<ellipse class="eo-shoulder" cx="0" cy="10" rx="300" ry="115"/>
<rect class="eo-pallet" x="-235" y="100" width="470" height="18" rx="6"/>
${neck}
<circle class="eo-trach" cx="0" cy="-18" r="9"/>
<ellipse class="eo-spine" cx="0" cy="62" rx="16" ry="14"/>
<g class="eo-thy"><ellipse cx="-19" cy="-38" rx="10" ry="11"/><ellipse cx="19" cy="-38" rx="10" ry="11"/><rect x="-14" y="-50" width="28" height="7" rx="3"/></g>
<path class="eo-arc1"/><path class="eo-arc2"/>
<g class="eo-heads"></g>
<text x="-370" y="-278">END-ON, FROM THE FEET</text><text x="370" y="290" text-anchor="end">dashed: shoulders and arms</text>
</g></svg>
<div class="legend-row"><span><i style="background:var(--accent)"></i>angles covered by head 1</span><span><i style="background:var(--heat)"></i>head 2</span></div>`;

export const CSS = CLIN_CSS + `
.console{position:absolute;left:12px;top:30px;z-index:2;width:min(300px,34%);background:#111214;color:#d8d8d8;border-radius:8px;padding:9px 10px 8px;box-shadow:0 12px 28px -14px #000a;font:12px/1.35 var(--font-body)}
.console .c-head{display:flex;align-items:center;gap:7px;margin-bottom:7px}.console .c-head i{width:7px;height:7px;border-radius:50%;background:#4cc38a}
.console .c-head b{font-weight:600;flex:1}.console .c-head span{font:500 9.5px/1 var(--font-mono);letter-spacing:.1em;color:#8a8a8a}
.console .c-tabs{display:flex;gap:4px;margin-bottom:7px}.console .c-tabs button{flex:1;height:22px;border:1px solid #33353a;background:transparent;color:#a8a8a8;border-radius:4px;font:500 11px/1 var(--font-body);cursor:pointer}
.console .c-tabs button[aria-pressed="true"]{background:#9d94ff;border-color:#9d94ff;color:#0b0b0c}
.console .c-img{position:relative;background:#000;border-radius:4px;overflow:hidden;aspect-ratio:1}
.console .c-img canvas{width:100%;height:100%;display:block;image-rendering:pixelated}
.console .c-img span{position:absolute;font:500 9px/1 var(--font-mono);color:#9d94ff;letter-spacing:.08em}
.console .m-r{left:6px;top:50%}.console .m-l{right:6px;top:50%}.console .m-t{left:6px;top:6px}
.console .c-two{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.console .sino{aspect-ratio:1}
.console .c-note{margin:6px 0 0;font:10.5px/1.35 var(--font-mono);color:#9a9a9a;min-height:2.7em}
.console .c-pane[hidden]{display:none}
.fx .tr{fill:var(--hot);stroke:#c97a10;stroke-width:.4;vector-effect:non-scaling-stroke}
.fx .hitflash{fill:url(#g-flash-c)}
.endon{width:100%;height:auto;display:block;max-height:230px;background:var(--bg);border-radius:4px}
.endon text{font:19px var(--font-mono);fill:var(--muted);letter-spacing:.04em}
.eo-shoulder{fill:none;stroke:var(--muted);stroke-dasharray:8 6;stroke-width:1.5}
.eo-neck{fill:#f1e2d6;stroke:#c9ad98;stroke-width:1.5}
.eo-pallet{fill:var(--anatomy-shade-1);stroke:var(--muted);stroke-width:1}
.eo-trach{fill:var(--bg);stroke:#c9ad98;stroke-width:1.2}.eo-spine{fill:#e3e0da;stroke:#b9b3a8}
.eo-thy *{fill:var(--hot)}
.eo-house{fill:var(--anatomy-shade-2);stroke:var(--ink-2);stroke-width:1.4}
.eo-col{fill:#a8adb6;stroke:var(--ink-2);stroke-width:1.4}
.eo-arc1{fill:none;stroke:var(--accent);stroke-width:8;stroke-linecap:round;opacity:.8}.eo-arc2{fill:none;stroke:var(--heat);stroke-width:8;stroke-linecap:round;opacity:.8}
/* the near head is drawn see-through so the neck stays visible */
.heads-front .hd{fill-opacity:.42;stroke-opacity:.42}.heads-front .hd.col{fill-opacity:.55}.heads-front .iso-edge{opacity:.8}
@media (max-height:760px){.console{width:min(250px,30%)}.endon{max-height:170px}}
`;

export const DATA = { X: CG.extras(), PARTS: CLIN_PARTS, STEPS: CLIN_STEPS, ACTS, W: CG.WIDTH, H: CG.HEIGHT, MODELS: CG.models(), K: G.scaleOf(CG.P), VIEW: G.viewOf(CG.P) };

export function html(hidden) {
  const svg = CG.build().replace(/(<svg[^>]*>)/, `$1${DEFS}`);
  return modeHtml({
    id: "clinical", title: "Fig 1 · thyroid scan", figLabel: "dual-head SPECT · gantry cut open", svg, overlay,
    parts: CLIN_PARTS, steps: CLIN_STEPS, controls, controlsTitle: "Acquisition", controlsNote: "set on the console",
    result, resultTitle: "Orbit", resultNote: "where the heads are", processName: "Thyroid scan", hidden,
  });
}
