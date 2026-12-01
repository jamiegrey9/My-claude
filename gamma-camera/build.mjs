// node build.mjs → gamma-camera.html (Artifact body) + gamma-camera-standalone.html
import { writeFileSync, readFileSync, existsSync } from "node:fs";
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { modeHtml, pagesHtml, standalone } from "./engine/page.mjs";
import { CSS, SHORT_CSS } from "./styles.mjs";
import * as DG from "./detector-geo.mjs";
import { DET_PARTS, DET_STEPS } from "./content-detector.mjs";

const ONLY = process.argv[2] || "";
const DEFS = `<defs><radialGradient id="g-flash"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#9fd0ff"/><stop offset="1" stop-color="#4a90ff" stop-opacity="0"/></radialGradient><radialGradient id="g-hot"><stop offset="0" stop-color="#fff3c4"/><stop offset=".45" stop-color="#ffb02e" stop-opacity=".85"/><stop offset="1" stop-color="#ff8a00" stop-opacity="0"/></radialGradient><radialGradient id="g-pc"><stop offset="0" stop-color="#cfe6ff"/><stop offset=".6" stop-color="#5aa7ff" stop-opacity=".75"/><stop offset="1" stop-color="#2f7fd8" stop-opacity="0"/></radialGradient></defs>`;
const withDefs = (svg) => svg.replace(/(<svg[^>]*>)/, `$1${DEFS}`);

/* ---------------- detector mode ---------------- */
const DX = DG.extras();
const DET_ACTS = { phantom: 0, support: 0, collimator: 1, window: 2, crystal: 2, "light-guide": 3, "pmt-array": 3, pmt: 4, "mu-metal": 4, preamps: 4, electronics: 5, cable: 7, shielding: 0, housing: 0, mount: 0 };
const detOverlay = `<div class="inset det-map" aria-hidden="true">
<svg class="hexmap" width="200" height="150" viewBox="10 4 200 146">
<rect class="frame" x="${110 - 300 * .3}" y="${76 - 228 * .3}" width="${600 * .3}" height="${456 * .3}" rx="3"/>
<g class="tubes"></g>
<line class="cut" x1="14" x2="206" y1="76" y2="76"/>
<circle class="truth" r="5" opacity="0"/><path class="cross" opacity="0"/>
</svg>
<div class="lab">PMT ARRAY FROM ABOVE · <span style="color:var(--accent)">- - cut plane</span></div>
<div class="lab"><span style="color:var(--ink)">+</span> calculated position · <span style="color:var(--gam)">○</span> true position</div>
</div>`;
const detControls = `
<div class="ctl"><span class="lab">Window</span><div class="seg" role="group" aria-label="Energy window"><button type="button" data-win="15" aria-pressed="false">15 %</button><button type="button" data-win="20" aria-pressed="true">20 %</button><button type="button" data-win="open" aria-pressed="false">Open</button></div></div>
<div class="ctl"><span class="lab">Around</span><div class="seg" role="group" aria-label="Material around the phantom"><button type="button" data-med="air" aria-pressed="false">Air</button><button type="button" data-med="water" aria-pressed="true">Water</button></div></div>
<div class="ctl"><span class="lab">Events</span><div class="seg" role="group" aria-label="How many events to draw"><button type="button" data-pace="one" aria-pressed="true">Follow one</button><button type="button" data-pace="many" aria-pressed="false">Many</button></div></div>
<p class="note">Water round the phantom scatters photons, like the tissue of a neck. Open the window to see what scatter does to the image.</p>`;
const detResult = `<div class="rv">
<figure><figcaption>Energy (Z) spectrum</figcaption>
<svg class="spec" viewBox="0 0 200 124" role="img" aria-label="Energy spectrum of detected events with the energy window">
<rect class="win" y="8" height="96" rx="1"/><path class="hist" d=""/><line class="axis" x1="6" x2="194" y1="104" y2="104"/>
<line class="pk" x1="${6 + (140 - 40) / 152 * 188}" x2="${6 + (140 - 40) / 152 * 188}" y1="104" y2="108"/>
<text x="${6 + (140 - 40) / 152 * 188}" y="118" text-anchor="middle">140</text><text x="${6 + (100 - 40) / 152 * 188}" y="118" text-anchor="middle">100</text><text x="194" y="118" text-anchor="end">keV</text>
<text class="winlab" x="8" y="16"></text><text class="tag" x="${6 + (98 - 40) / 152 * 188}" y="60" text-anchor="middle">scatter</text>
<circle class="ev" r="3.5" opacity="0"/></svg></figure>
<figure><figcaption>Image (counts)</figcaption><canvas class="img" width="64" height="64" aria-label="Image of the phantom building up"></canvas></figure>
</div>
<div class="legend-row"><span><i style="background:var(--accent-soft);border:1px solid var(--accent)"></i>window</span><span><i style="background:var(--ok);border-radius:50%"></i>accepted</span><span><i style="background:var(--bad);border-radius:50%"></i>rejected</span></div>`;
const DET_CSS = `
.det-map{left:12px;top:30px;padding:8px 10px 8px;background:var(--surface);border:1px solid var(--rule);border-radius:6px;box-shadow:0 8px 22px -14px #0006;opacity:calc(.35 + var(--map,0)*.65)}
.det-map .lab{margin-top:3px;text-align:left}
.stage[data-water] .glassy.acrylic .iso-fill,.stage[data-water] .glassy.acrylic .iso-shade,.stage[data-water] .glassy.acrylic .iso-top{fill-opacity:.34}
.stage[data-water] .cs.cut-acr{fill-opacity:.32}
.spec .win{fill:var(--accent-soft);stroke:var(--accent);stroke-width:.6}
.spec .hist{fill:var(--ink-2);fill-opacity:.55;stroke:var(--ink-2);stroke-width:.6;stroke-linejoin:round}
.spec .axis,.spec .pk{stroke:var(--muted);stroke-width:.8}
.spec text{font:7.5px var(--font-mono);fill:var(--muted)}
.spec .winlab{fill:var(--accent)}
.spec .ev.ok{fill:var(--ok)}.spec .ev.bad{fill:var(--bad)}
`;
const detSvg = withDefs(DG.build());
const detHtml = modeHtml({
  id: "detector", title: "Fig 2 · one detector head", figLabel: "Anger camera head · half section", svg: detSvg, overlay: detOverlay,
  parts: DET_PARTS, steps: DET_STEPS, controls: detControls, controlsTitle: "Detector", controlsNote: "what you can change",
  result: detResult, resultTitle: "Signals", resultNote: "fast acquisition, sped up", processName: "One photon", hidden: ONLY !== "detector",
});
const DATA_DET = { X: DX, PARTS: DET_PARTS, STEPS: DET_STEPS, ACTS: DET_ACTS, W: DG.WIDTH, H: DG.HEIGHT, MODELS: DG.models(), K: G.scaleOf(DG.P), VIEW: G.viewOf(DG.P) };

/* ---------------- clinical mode ---------------- */
let clin = null;
if (existsSync(new URL("./clinical-geo.mjs", import.meta.url))) clin = await import("./clinical-build.mjs");

const modes = [];
if (clin) modes.push({ id: "clinical", label: "Clinical", sub: "thyroid scan", lede: clin.LEDE, html: clin.html(ONLY === "detector") });
modes.push({ id: "detector", label: "Detector", sub: "inside one head", lede: "One detector head cut in half over a thyroid phantom. Press Play to follow one 140 keV photon to a count in the image, or click any part to pull it out and turn it in 3D. Motion slowed; holes drawn larger.", html: detHtml });
if (!clin) modes[0].html = modes[0].html.replace(' hidden>', '>');

const SWITCH = `
(() => {
  const btns = [...document.querySelectorAll("[data-modesw]")];
  const lede = document.querySelector("[data-lede]");
  const ID = ["back", "play", "next"];
  function show(id, push){
    btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.modesw === id)));
    document.querySelectorAll(".mode").forEach((m) => {
      const on = m.dataset.mode === id;
      if (!on && !m.hidden){ const s = m.dataset.mode === "clinical" ? window.simClin : window.simDet; if (s){ s.select(null); s.pause(); } }
      m.hidden = !on;
      ID.forEach((n) => { const b = m.querySelector("[data-ctl=" + n + "]"); if (on) b.id = n; else b.removeAttribute("id"); });
    });
    lede.textContent = LEDES[id];
    if (push) try { history.replaceState(null, "", "#" + id); } catch (e) {}
  }
  btns.forEach((b) => b.addEventListener("click", () => show(b.dataset.modesw, true)));
  const h = (location.hash || "").slice(1);
  if (h && document.querySelector('[data-mode="' + h + '"]')) show(h, false);
})();`;

const html = pagesHtml({
  title: "Dual-Head Gamma Camera",
  eyebrow: "Nuclear medicine · SPECT gamma camera · Tc-99m",
  credit: { name: "Jamie Farshadi", email: "jamie.farshadi@nhs.net" },
  modes,
  css: CSS + DET_CSS + (clin ? clin.CSS : "") + SHORT_CSS,
  kitCss: k.ISO_CSS,
  data: { DATA_DET, ...(clin ? { DATA_CLIN: clin.DATA } : {}) },
  script: (clin ? readFileSync(new URL("./clin-script.js", import.meta.url), "utf8") : "") + readFileSync(new URL("./det-script.js", import.meta.url), "utf8") + SWITCH,
});
writeFileSync("gamma-camera.html", html);
writeFileSync("gamma-camera-standalone.html", standalone(html));
console.log("wrote gamma-camera.html", (html.length / 1024).toFixed(0) + " KB");
